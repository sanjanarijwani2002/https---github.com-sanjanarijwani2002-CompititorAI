"""Change detection + AI summarization."""
import os
import re
import uuid
from typing import List, Optional, Tuple
from emergentintegrations.llm.chat import LlmChat, UserMessage
from models import PageContent, SocialPost, ChangeItem


AI_SYSTEM_PROMPT = """You are a sharp competitive intelligence analyst briefing a busy marketing manager every morning.
Your job: turn a raw competitor change into a clean, scannable insight.

Rules:
- Output MUST be valid JSON with exactly two keys: "summary" (array of 2-4 short bullet points, each <= 14 words, no emojis) and "why_it_matters" (1 sentence, <= 30 words, actionable, business-angle).
- Tone: confident, clear, no hedging, no fluff, no marketing-speak, no preambles.
- Focus on what a marketer can DO with this information.
- NEVER invent facts. If the change is tiny, say so plainly.
- Do not wrap JSON in markdown code fences. Return raw JSON only.
"""


def _clean(text: str) -> str:
    text = re.sub(r"\s+", " ", text or "").strip()
    return text


def _sentences(text: str) -> List[str]:
    text = _clean(text)
    parts = re.split(r"(?<=[.!?])\s+", text)
    return [p.strip() for p in parts if len(p.strip()) > 20]


def diff_pages(old: Optional[PageContent], new: PageContent) -> Optional[str]:
    """Return a human-readable diff preview, or None if no meaningful change."""
    if new.status == "failed":
        return None
    new_text = _clean(new.content)
    if not new_text:
        return None

    if old is None or old.status == "failed" or not _clean(old.content):
        preview = new_text[:600]
        return f"[NEW PAGE TRACKED]\nTitle: {new.title}\nFirst 600 chars:\n{preview}"

    old_text = _clean(old.content)
    if old_text == new_text:
        return None

    old_sents = set(_sentences(old_text))
    new_sents = _sentences(new_text)
    added = [s for s in new_sents if s not in old_sents]

    # Also detect title change
    title_change = ""
    if old.title and new.title and old.title.strip() != new.title.strip():
        title_change = f"Title changed: '{old.title}' → '{new.title}'\n"

    # Detect word-count delta
    delta = new.word_count - old.word_count
    meta = f"Word count: {old.word_count} → {new.word_count} (Δ {delta:+d})\n"

    if not added and not title_change and abs(delta) < 20:
        return None

    added_preview = "\n".join(f"• {s[:220]}" for s in added[:6])
    if not added_preview:
        added_preview = "(no new sentences detected, minor text changes only)"

    return f"{title_change}{meta}\nNew / changed text:\n{added_preview}"


def diff_social(old_posts: List[SocialPost], new_posts: List[SocialPost]) -> List[SocialPost]:
    """Return posts that are new (not in old list by content match)."""
    old_contents = {p.content for p in old_posts}
    return [p for p in new_posts if p.content not in old_contents]


async def ai_summarize_change(
    competitor_name: str,
    source_label: str,
    diff_text: str,
    api_key: str,
) -> Tuple[List[str], str]:
    """Call GPT-5.2 for summary + why-it-matters. Returns (bullets, insight)."""
    try:
        chat = LlmChat(
            api_key=api_key,
            session_id=f"digest-{uuid.uuid4()}",
            system_message=AI_SYSTEM_PROMPT,
        ).with_model("openai", "gpt-5.2")

        prompt = (
            f"Competitor: {competitor_name}\n"
            f"Source: {source_label}\n\n"
            f"Detected change:\n{diff_text[:3500]}\n\n"
            f"Return JSON now."
        )
        msg = UserMessage(text=prompt)
        raw = await chat.send_message(msg)

        # Try to parse JSON (strip fences if any)
        import json
        cleaned = raw.strip()
        if cleaned.startswith("```"):
            cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
            cleaned = re.sub(r"\s*```$", "", cleaned)
        data = json.loads(cleaned)
        summary = data.get("summary", [])
        if isinstance(summary, str):
            summary = [summary]
        why = data.get("why_it_matters", "") or ""
        return (summary[:5], str(why)[:400])
    except Exception as e:
        # Fallback to extractive summary
        lines = [ln.lstrip("• ").strip() for ln in diff_text.split("\n") if ln.strip().startswith("•")]
        bullets = lines[:3] if lines else [f"Update detected on {source_label}."]
        return (
            bullets,
            f"Worth a quick look — change observed on {source_label}. (AI offline: {str(e)[:80]})",
        )


async def ai_summarize_social(
    competitor_name: str,
    platform: str,
    post_content: str,
    api_key: str,
) -> Tuple[List[str], str]:
    """Summarize a single social post into bullets + insight."""
    try:
        chat = LlmChat(
            api_key=api_key,
            session_id=f"social-{uuid.uuid4()}",
            system_message=AI_SYSTEM_PROMPT,
        ).with_model("openai", "gpt-5.2")

        prompt = (
            f"Competitor: {competitor_name}\n"
            f"Platform: {platform.upper()}\n\n"
            f"New post content:\n{post_content}\n\n"
            f"Summarize what's being announced and why a competing marketer should care. Return JSON."
        )
        raw = await chat.send_message(UserMessage(text=prompt))
        import json
        cleaned = raw.strip()
        if cleaned.startswith("```"):
            cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
            cleaned = re.sub(r"\s*```$", "", cleaned)
        data = json.loads(cleaned)
        summary = data.get("summary", [])
        if isinstance(summary, str):
            summary = [summary]
        return (summary[:5], str(data.get("why_it_matters", ""))[:400])
    except Exception as e:
        return (
            [post_content[:150]],
            f"Monitor this channel — new activity on {platform}. (AI offline: {str(e)[:80]})",
        )


def get_api_key() -> str:
    key = os.environ.get("EMERGENT_LLM_KEY")
    if not key:
        raise RuntimeError("EMERGENT_LLM_KEY not set")
    return key
