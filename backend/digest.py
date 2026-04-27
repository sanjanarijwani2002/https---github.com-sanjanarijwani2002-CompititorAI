"""Digest generation pipeline: scrape -> diff -> AI summarize -> assemble."""
from datetime import datetime, timezone
from typing import List, Optional
import asyncio

from models import (
    Competitor, Snapshot, PageContent, Digest, DigestEntry, ChangeItem, now_iso,
)
from scraper import scrape_page, generate_mock_social_posts
from ai import diff_pages, diff_social, ai_summarize_change, ai_summarize_social, get_api_key


SOURCE_LABELS = {"homepage": "Homepage", "pricing": "Pricing Page", "blog": "Blog"}
PLATFORM_LABELS = {"linkedin": "LinkedIn", "twitter": "Twitter / X", "instagram": "Instagram"}


async def build_snapshot_for_competitor(competitor: Competitor, date_str: str, seed_offset: int = 0) -> Snapshot:
    """Scrape all URLs + generate mock social posts for a competitor."""
    pages: List[PageContent] = []
    targets = []
    if competitor.website:
        targets.append((competitor.website, "homepage"))
    if competitor.pricing_url:
        targets.append((competitor.pricing_url, "pricing"))
    if competitor.blog_url:
        targets.append((competitor.blog_url, "blog"))

    # Run scrapes in thread pool (requests is sync)
    loop = asyncio.get_event_loop()
    for url, ptype in targets:
        page = await loop.run_in_executor(None, scrape_page, url, ptype)
        pages.append(page)

    social = generate_mock_social_posts(
        competitor.linkedin_handle,
        competitor.twitter_handle,
        competitor.instagram_handle,
        seed_offset=seed_offset,
    )

    return Snapshot(
        competitor_id=competitor.id,
        date=date_str,
        pages=pages,
        social_posts=social,
    )


async def build_digest_entry(
    competitor: Competitor,
    new_snapshot: Snapshot,
    prev_snapshot: Optional[Snapshot],
    api_key: str,
) -> DigestEntry:
    """Diff snapshots and AI-summarize the changes into a DigestEntry."""
    changes: List[ChangeItem] = []

    # Website page diffs
    prev_pages = {p.page_type: p for p in (prev_snapshot.pages if prev_snapshot else [])}
    for page in new_snapshot.pages:
        diff = diff_pages(prev_pages.get(page.page_type), page)
        if not diff:
            continue
        bullets, why = await ai_summarize_change(
            competitor.name, SOURCE_LABELS.get(page.page_type, page.page_type), diff, api_key
        )
        change_type = "NEW" if prev_pages.get(page.page_type) is None else "UPDATED"
        changes.append(ChangeItem(
            source_type="website",
            source_label=SOURCE_LABELS.get(page.page_type, page.page_type),
            source_url=page.url,
            change_type=change_type,
            summary=bullets,
            why_it_matters=why,
            raw_diff_preview=diff[:800],
        ))

    # Social diffs
    new_social = diff_social(
        prev_snapshot.social_posts if prev_snapshot else [],
        new_snapshot.social_posts,
    )
    for post in new_social:
        bullets, why = await ai_summarize_social(competitor.name, post.platform, post.content, api_key)
        changes.append(ChangeItem(
            source_type="social",
            source_label=PLATFORM_LABELS.get(post.platform, post.platform),
            source_url=post.url,
            change_type="NEW",
            summary=bullets,
            why_it_matters=why,
            raw_diff_preview=post.content,
        ))

    return DigestEntry(
        competitor_id=competitor.id,
        competitor_name=competitor.name,
        logo_url=competitor.logo_url,
        website=competitor.website,
        changes=changes,
        has_changes=len(changes) > 0,
    )


async def generate_headline(total_changes: int, top_competitors: List[str], api_key: str) -> str:
    """Short newspaper-style headline for the digest."""
    if total_changes == 0:
        return "Quiet Morning on the Competitive Front"
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        import uuid as _uuid
        chat = LlmChat(
            api_key=api_key,
            session_id=f"headline-{_uuid.uuid4()}",
            system_message=(
                "You write newspaper-style headlines for a daily competitor intel digest. "
                "Tone: confident, Bloomberg-meets-NYT. 6 to 10 words. No quotes. No emoji. Title Case."
            ),
        ).with_model("openai", "gpt-5.2")
        prompt = f"Today's digest covers {total_changes} changes across {', '.join(top_competitors[:4])}. Write ONE headline."
        raw = await chat.send_message(UserMessage(text=prompt))
        return raw.strip().strip('"').strip("'")[:120]
    except Exception:
        return f"{total_changes} Moves Across the Competitive Landscape"
