from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Literal
from datetime import datetime, timezone
import uuid


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------- Competitor ----------
class CompetitorBase(BaseModel):
    name: str
    website: str
    pricing_url: Optional[str] = None
    blog_url: Optional[str] = None
    linkedin_handle: Optional[str] = None
    twitter_handle: Optional[str] = None
    instagram_handle: Optional[str] = None
    tagline: Optional[str] = None
    logo_url: Optional[str] = None


class CompetitorCreate(CompetitorBase):
    pass


class CompetitorUpdate(BaseModel):
    name: Optional[str] = None
    website: Optional[str] = None
    pricing_url: Optional[str] = None
    blog_url: Optional[str] = None
    linkedin_handle: Optional[str] = None
    twitter_handle: Optional[str] = None
    instagram_handle: Optional[str] = None
    tagline: Optional[str] = None
    logo_url: Optional[str] = None
    active: Optional[bool] = None


class Competitor(CompetitorBase):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    active: bool = True
    created_at: str = Field(default_factory=now_iso)


# ---------- Snapshot ----------
class PageContent(BaseModel):
    url: str
    page_type: str  # homepage | pricing | blog
    title: Optional[str] = None
    content: str = ""
    word_count: int = 0
    fetched_at: str = Field(default_factory=now_iso)
    status: str = "ok"  # ok | failed


class SocialPost(BaseModel):
    platform: Literal["linkedin", "twitter", "instagram"]
    handle: str
    content: str
    posted_at: str
    url: str
    is_demo: bool = True


class Snapshot(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    competitor_id: str
    date: str  # YYYY-MM-DD
    pages: List[PageContent] = []
    social_posts: List[SocialPost] = []
    created_at: str = Field(default_factory=now_iso)


# ---------- Digest ----------
class ChangeItem(BaseModel):
    source_type: str  # website | social
    source_label: str  # "Homepage", "Pricing", "LinkedIn", etc.
    source_url: Optional[str] = None
    change_type: str  # NEW | UPDATED | DROPPED
    summary: List[str] = []  # AI bullet points
    why_it_matters: str = ""  # AI insight
    raw_diff_preview: Optional[str] = None


class DigestEntry(BaseModel):
    competitor_id: str
    competitor_name: str
    logo_url: Optional[str] = None
    website: str
    changes: List[ChangeItem] = []
    has_changes: bool = True


class Digest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    date: str  # YYYY-MM-DD
    generated_at: str = Field(default_factory=now_iso)
    entries: List[DigestEntry] = []
    headline: str = ""
    total_changes: int = 0
    status: str = "completed"  # running | completed | failed


# ---------- Settings ----------
class Settings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = "global"
    email: Optional[str] = None
    whatsapp: Optional[str] = None
    delivery_time: str = "09:00"
    timezone: str = "UTC"
    last_run: Optional[str] = None
    next_run: Optional[str] = None
