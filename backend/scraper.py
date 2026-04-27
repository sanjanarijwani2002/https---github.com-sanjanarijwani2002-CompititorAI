"""Website scraper and social media mock generator."""
import requests
from bs4 import BeautifulSoup
from typing import Optional, List
import random
from datetime import datetime, timezone, timedelta
from models import PageContent, SocialPost


HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    )
}


def scrape_page(url: str, page_type: str) -> PageContent:
    """Fetch a page and extract title + visible text."""
    try:
        resp = requests.get(url, headers=HEADERS, timeout=12, allow_redirects=True)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, "lxml")

        # Remove scripts & styles
        for tag in soup(["script", "style", "noscript", "svg", "iframe"]):
            tag.decompose()

        title = (soup.title.string.strip() if soup.title and soup.title.string else "")
        text = soup.get_text(separator=" ", strip=True)
        # Collapse whitespace
        text = " ".join(text.split())
        # Cap at 6000 chars to keep prompt size sane
        content = text[:6000]
        word_count = len(content.split())

        return PageContent(
            url=url,
            page_type=page_type,
            title=title[:300],
            content=content,
            word_count=word_count,
            status="ok",
        )
    except Exception as e:
        return PageContent(
            url=url,
            page_type=page_type,
            title="",
            content=f"[scrape_failed] {str(e)[:200]}",
            word_count=0,
            status="failed",
        )


# ---------- Mock social media ----------
SOCIAL_TEMPLATES = {
    "linkedin": [
        "Excited to announce {feature} — designed to help teams ship faster. Read more in the comments.",
        "We just crossed {milestone} customers worldwide. Thank you for trusting us with your workflow.",
        "Hiring: We're looking for a {role} to join our team. Remote-friendly. Link below.",
        "New case study: How {client} reduced their {metric} by 47% using our platform.",
        "Our product team just shipped a major update to {feature}. Here's what's new.",
    ],
    "twitter": [
        "shipped: {feature}. finally. 🚢",
        "{feature} is now in public beta. who wants early access?",
        "weekly build notes → {feature} got a complete rewrite. 3x faster.",
        "quiet release week but {feature} quietly got better.",
        "hot take: {metric} is the only metric that matters for {role} teams.",
    ],
    "instagram": [
        "Behind the scenes at HQ — prepping for the {feature} launch next week.",
        "Team offsite vibes. Working on {feature} together, in person.",
        "Our founder on stage at {milestone}. Proud moment for the team.",
        "New office, new energy. Swipe to see where we're building {feature}.",
    ],
}

FEATURES = [
    "AI-powered templates", "native integrations", "workspace analytics",
    "the mobile app", "the API v3", "enterprise SSO", "collaborative editing",
    "smart search", "automation rules", "the command palette",
]
MILESTONES = ["100k", "250k", "500k", "1M"]
ROLES = ["senior engineer", "product designer", "growth marketer", "developer advocate"]
METRICS = ["onboarding time", "support tickets", "time-to-value", "churn"]
CLIENTS = ["Acme Corp", "Stripe", "Vercel", "Linear Inc.", "Retool"]


def generate_mock_social_posts(
    handle_linkedin: Optional[str],
    handle_twitter: Optional[str],
    handle_instagram: Optional[str],
    seed_offset: int = 0,
) -> List[SocialPost]:
    """Generate 2-4 realistic looking demo social posts across handles."""
    rnd = random.Random(datetime.now(timezone.utc).strftime("%Y-%m-%d") + str(seed_offset))
    posts: List[SocialPost] = []

    def _fill(template: str) -> str:
        return template.format(
            feature=rnd.choice(FEATURES),
            milestone=rnd.choice(MILESTONES),
            role=rnd.choice(ROLES),
            metric=rnd.choice(METRICS),
            client=rnd.choice(CLIENTS),
        )

    now = datetime.now(timezone.utc)
    handles = [
        ("linkedin", handle_linkedin),
        ("twitter", handle_twitter),
        ("instagram", handle_instagram),
    ]
    for platform, handle in handles:
        if not handle:
            continue
        # 60% chance of a post per platform
        if rnd.random() > 0.4:
            template = rnd.choice(SOCIAL_TEMPLATES[platform])
            content = _fill(template)
            posted = now - timedelta(hours=rnd.randint(1, 20))
            url_map = {
                "linkedin": f"https://linkedin.com/company/{handle}",
                "twitter": f"https://twitter.com/{handle}",
                "instagram": f"https://instagram.com/{handle}",
            }
            posts.append(
                SocialPost(
                    platform=platform,
                    handle=handle,
                    content=content,
                    posted_at=posted.isoformat(),
                    url=url_map[platform],
                    is_demo=True,
                )
            )
    return posts
