"""Seed initial competitors and a demo digest so the dashboard looks alive on first load."""
from datetime import datetime, timezone, timedelta
from models import (
    Competitor, Snapshot, PageContent, SocialPost, Digest, DigestEntry, ChangeItem,
)


SEED_COMPETITORS = [
    {
        "name": "Notion",
        "website": "https://www.notion.so",
        "pricing_url": "https://www.notion.so/pricing",
        "blog_url": "https://www.notion.so/blog",
        "linkedin_handle": "notionhq",
        "twitter_handle": "NotionHQ",
        "instagram_handle": "notionhq",
        "tagline": "The connected workspace for your notes, docs, and projects.",
        "logo_url": "https://logo.clearbit.com/notion.so",
    },
    {
        "name": "Linear",
        "website": "https://linear.app",
        "pricing_url": "https://linear.app/pricing",
        "blog_url": "https://linear.app/blog",
        "linkedin_handle": "linear",
        "twitter_handle": "linear",
        "instagram_handle": "linear",
        "tagline": "The issue tracking tool you'll enjoy using.",
        "logo_url": "https://logo.clearbit.com/linear.app",
    },
    {
        "name": "Figma",
        "website": "https://www.figma.com",
        "pricing_url": "https://www.figma.com/pricing/",
        "blog_url": "https://www.figma.com/blog/",
        "linkedin_handle": "figma",
        "twitter_handle": "figma",
        "instagram_handle": "figma",
        "tagline": "The collaborative interface design tool.",
        "logo_url": "https://logo.clearbit.com/figma.com",
    },
]


DEMO_DIGEST_ENTRIES = [
    {
        "competitor_name": "Notion",
        "logo_url": "https://logo.clearbit.com/notion.so",
        "website": "https://www.notion.so",
        "changes": [
            {
                "source_type": "website",
                "source_label": "Pricing Page",
                "source_url": "https://www.notion.so/pricing",
                "change_type": "UPDATED",
                "summary": [
                    "Business plan now includes unlimited AI responses at no extra cost.",
                    "Enterprise tier adds SCIM provisioning and audit log export.",
                    "Removed the separate Notion AI $10/mo add-on line item.",
                ],
                "why_it_matters": "Bundling AI into the core tier resets the competitive floor — expect pressure on every tool that still charges extra for AI features.",
                "raw_diff_preview": "New text: 'Unlimited AI included on Business and Enterprise plans.' Removed: 'Notion AI add-on $10/member/month.'",
            },
            {
                "source_type": "social",
                "source_label": "LinkedIn",
                "source_url": "https://linkedin.com/company/notionhq",
                "change_type": "NEW",
                "summary": [
                    "Announced Notion Mail general availability.",
                    "Claims 3x faster triage vs. Gmail for power users.",
                    "Free during beta through end of quarter.",
                ],
                "why_it_matters": "Notion is quietly building a productivity suite — watch for bundle plays that cross-sell docs users into mail and calendar.",
                "raw_diff_preview": "Notion Mail is here. Native. Fast. Built for the way you already work.",
            },
        ],
    },
    {
        "competitor_name": "Linear",
        "logo_url": "https://logo.clearbit.com/linear.app",
        "website": "https://linear.app",
        "changes": [
            {
                "source_type": "website",
                "source_label": "Homepage",
                "source_url": "https://linear.app",
                "change_type": "UPDATED",
                "summary": [
                    "New hero copy emphasizes 'purpose-built for product teams'.",
                    "Added customer logo row with Scale AI, Ramp, and Vercel.",
                    "Swapped demo video for an interactive product walkthrough.",
                ],
                "why_it_matters": "Linear is repositioning from dev-only to cross-functional product teams — a direct wedge against Jira and ClickUp.",
                "raw_diff_preview": "Title: 'Linear — Issue tracking for modern software teams' → 'Linear — The tool purpose-built for product teams'",
            },
        ],
    },
    {
        "competitor_name": "Figma",
        "logo_url": "https://logo.clearbit.com/figma.com",
        "website": "https://www.figma.com",
        "changes": [
            {
                "source_type": "website",
                "source_label": "Blog",
                "source_url": "https://www.figma.com/blog/",
                "change_type": "NEW",
                "summary": [
                    "Published 'Figma Make' launch post — AI-to-prototype tool.",
                    "Positions itself against Vercel v0 and Lovable.",
                    "Rolling out to Professional and above, no waitlist.",
                ],
                "why_it_matters": "Figma is entering the AI-code-gen arena — design-to-production workflow is the new battleground; reposition messaging around end-to-end speed.",
                "raw_diff_preview": "Today we're launching Figma Make — turn any design into a working prototype with natural language.",
            },
            {
                "source_type": "social",
                "source_label": "Twitter / X",
                "source_url": "https://twitter.com/figma",
                "change_type": "NEW",
                "summary": [
                    "Teasing Config 2026 speaker lineup.",
                    "First time hosting a parallel track in APAC.",
                ],
                "why_it_matters": "Config remains the industry's biggest design-tool event — plan your counter-programming or partnership pitches early.",
                "raw_diff_preview": "Config 2026 speakers dropping next week. First ever APAC track.",
            },
        ],
    },
]


async def ensure_seed_data(db) -> None:
    """Create seed competitors if DB is empty, and make sure today's digest exists."""
    count = await db.competitors.count_documents({})
    if count == 0:
        # Seed competitors
        for spec in SEED_COMPETITORS:
            c = Competitor(**spec)
            await db.competitors.insert_one(c.model_dump())

    # Make sure a demo digest exists for today if no digest at all
    dcount = await db.digests.count_documents({})
    if dcount == 0:
        # Build seed digest using today's date
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        comps = await db.competitors.find({}, {"_id": 0}).to_list(100)
        name_to_id = {c["name"]: c["id"] for c in comps}

        entries = []
        total = 0
        for raw in DEMO_DIGEST_ENTRIES:
            comp_id = name_to_id.get(raw["competitor_name"])
            if not comp_id:
                continue
            changes = [ChangeItem(**ch) for ch in raw["changes"]]
            entries.append(DigestEntry(
                competitor_id=comp_id,
                competitor_name=raw["competitor_name"],
                logo_url=raw.get("logo_url"),
                website=raw["website"],
                changes=changes,
                has_changes=len(changes) > 0,
            ))
            total += len(changes)

        digest = Digest(
            date=today,
            entries=entries,
            headline="AI Bundles, Repositioning, and a Config Tease",
            total_changes=total,
            status="completed",
        )
        await db.digests.insert_one(digest.model_dump())

        # Also create a baseline snapshot for each competitor so diffs work next run
        for c in comps:
            snap = Snapshot(
                competitor_id=c["id"],
                date=(datetime.now(timezone.utc) - timedelta(days=1)).strftime("%Y-%m-%d"),
                pages=[
                    PageContent(
                        url=c.get("website", ""),
                        page_type="homepage",
                        title=f"{c['name']} — baseline",
                        content=f"Baseline snapshot for {c['name']}. {c.get('tagline', '')}",
                        word_count=10,
                        status="ok",
                    )
                ],
                social_posts=[],
            )
            await db.snapshots.update_one(
                {"competitor_id": c["id"], "date": snap.date},
                {"$set": snap.model_dump()},
                upsert=True,
            )
