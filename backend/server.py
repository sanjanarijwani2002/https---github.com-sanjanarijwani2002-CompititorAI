"""FastAPI server for Competitor Monitoring Automation."""
from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
import os
import logging
from pathlib import Path
from typing import List, Optional
from datetime import datetime, timezone, timedelta
import asyncio

from models import (
    Competitor, CompetitorCreate, CompetitorUpdate,
    Snapshot, Digest, DigestEntry, Settings, now_iso,
)
from digest import build_snapshot_for_competitor, build_digest_entry, generate_headline
from ai import get_api_key
from seed import ensure_seed_data

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI(title="Pulse Desk — Competitor Intel")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger("pulsedesk")

scheduler = AsyncIOScheduler(timezone="UTC")

# Flag to prevent concurrent runs
_run_lock = asyncio.Lock()


# ---------- Helpers ----------
def _today_str() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


async def _get_settings() -> Settings:
    doc = await db.settings.find_one({"id": "global"}, {"_id": 0})
    if not doc:
        s = Settings()
        await db.settings.insert_one(s.model_dump())
        return s
    return Settings(**doc)


async def _update_settings(**fields) -> Settings:
    await db.settings.update_one(
        {"id": "global"}, {"$set": fields}, upsert=True,
    )
    return await _get_settings()


# ---------- Competitors CRUD ----------
@api_router.get("/competitors", response_model=List[Competitor])
async def list_competitors():
    docs = await db.competitors.find({}, {"_id": 0}).sort("created_at", 1).to_list(500)
    return [Competitor(**d) for d in docs]


@api_router.post("/competitors", response_model=Competitor)
async def create_competitor(payload: CompetitorCreate):
    c = Competitor(**payload.model_dump())
    await db.competitors.insert_one(c.model_dump())
    return c


@api_router.get("/competitors/{competitor_id}", response_model=Competitor)
async def get_competitor(competitor_id: str):
    doc = await db.competitors.find_one({"id": competitor_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Competitor not found")
    return Competitor(**doc)


@api_router.patch("/competitors/{competitor_id}", response_model=Competitor)
async def update_competitor(competitor_id: str, payload: CompetitorUpdate):
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(400, "No fields to update")
    result = await db.competitors.update_one({"id": competitor_id}, {"$set": updates})
    if result.matched_count == 0:
        raise HTTPException(404, "Competitor not found")
    doc = await db.competitors.find_one({"id": competitor_id}, {"_id": 0})
    return Competitor(**doc)


@api_router.delete("/competitors/{competitor_id}")
async def delete_competitor(competitor_id: str):
    result = await db.competitors.delete_one({"id": competitor_id})
    if result.deleted_count == 0:
        raise HTTPException(404, "Competitor not found")
    # Also purge snapshots
    await db.snapshots.delete_many({"competitor_id": competitor_id})
    return {"deleted": True, "id": competitor_id}


# ---------- Snapshots (history per competitor) ----------
@api_router.get("/competitors/{competitor_id}/snapshots", response_model=List[Snapshot])
async def list_snapshots(competitor_id: str, limit: int = 30):
    docs = await db.snapshots.find(
        {"competitor_id": competitor_id}, {"_id": 0}
    ).sort("date", -1).to_list(limit)
    return [Snapshot(**d) for d in docs]


# ---------- Digests ----------
@api_router.get("/digests", response_model=List[Digest])
async def list_digests(limit: int = 30):
    docs = await db.digests.find({}, {"_id": 0}).sort("date", -1).to_list(limit)
    return [Digest(**d) for d in docs]


@api_router.get("/digests/latest", response_model=Optional[Digest])
async def latest_digest():
    doc = await db.digests.find_one({}, {"_id": 0}, sort=[("date", -1)])
    if not doc:
        return None
    return Digest(**doc)


@api_router.get("/digests/{digest_date}", response_model=Digest)
async def get_digest(digest_date: str):
    doc = await db.digests.find_one({"date": digest_date}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Digest not found for date")
    return Digest(**doc)


# ---------- Run Now + Scheduler ----------
async def run_digest_pipeline() -> Digest:
    """Core pipeline: for each active competitor, scrape -> diff vs previous -> AI summarize -> assemble digest."""
    async with _run_lock:
        api_key = get_api_key()
        today = _today_str()

        comp_docs = await db.competitors.find({"active": True}, {"_id": 0}).to_list(500)
        competitors = [Competitor(**d) for d in comp_docs]

        entries: List[DigestEntry] = []
        total_changes = 0

        for idx, comp in enumerate(competitors):
            # previous snapshot (most recent before today)
            prev_doc = await db.snapshots.find_one(
                {"competitor_id": comp.id, "date": {"$ne": today}},
                {"_id": 0},
                sort=[("date", -1)],
            )
            prev_snap = Snapshot(**prev_doc) if prev_doc else None

            # build fresh snapshot
            new_snap = await build_snapshot_for_competitor(comp, today, seed_offset=idx)
            # upsert today's snapshot (replace if already exists for today)
            await db.snapshots.update_one(
                {"competitor_id": comp.id, "date": today},
                {"$set": new_snap.model_dump()},
                upsert=True,
            )

            entry = await build_digest_entry(comp, new_snap, prev_snap, api_key)
            entries.append(entry)
            total_changes += len(entry.changes)

        headline = await generate_headline(total_changes, [c.name for c in competitors], api_key)

        digest = Digest(
            date=today,
            entries=entries,
            headline=headline,
            total_changes=total_changes,
            status="completed",
        )
        await db.digests.update_one(
            {"date": today}, {"$set": digest.model_dump()}, upsert=True,
        )
        await _update_settings(last_run=now_iso())
        logger.info(f"Digest generated for {today}: {total_changes} changes across {len(entries)} competitors")
        return digest


@api_router.post("/run-now", response_model=Digest)
async def run_now():
    """Trigger the digest pipeline immediately."""
    try:
        digest = await run_digest_pipeline()
        return digest
    except Exception as e:
        logger.exception("run-now failed")
        raise HTTPException(500, f"Pipeline failed: {e}")


# ---------- Settings ----------
@api_router.get("/settings", response_model=Settings)
async def get_settings_route():
    s = await _get_settings()
    # refresh next_run from scheduler
    job = scheduler.get_job("daily-digest")
    if job and job.next_run_time:
        s.next_run = job.next_run_time.astimezone(timezone.utc).isoformat()
    return s


@api_router.patch("/settings", response_model=Settings)
async def patch_settings(payload: Settings):
    data = payload.model_dump(exclude_unset=True, exclude={"id"})
    await _update_settings(**data)
    return await get_settings_route()


@api_router.get("/scheduler/status")
async def scheduler_status():
    job = scheduler.get_job("daily-digest")
    if not job:
        return {"active": False}
    return {
        "active": True,
        "next_run": job.next_run_time.astimezone(timezone.utc).isoformat() if job.next_run_time else None,
        "cron": "0 9 * * *",
        "timezone": "UTC",
    }


@api_router.get("/")
async def root():
    return {"service": "Pulse Desk", "status": "ok"}


# ---------- Startup ----------
@app.on_event("startup")
async def startup():
    # Ensure seed data
    try:
        await ensure_seed_data(db)
    except Exception as e:
        logger.exception(f"Seed failed: {e}")

    # Schedule daily digest at 9 AM UTC
    scheduler.add_job(
        run_digest_pipeline,
        trigger=CronTrigger(hour=9, minute=0),
        id="daily-digest",
        replace_existing=True,
        misfire_grace_time=3600,
    )
    scheduler.start()
    logger.info("Scheduler started — daily digest at 09:00 UTC")


@app.on_event("shutdown")
async def shutdown():
    if scheduler.running:
        scheduler.shutdown(wait=False)
    client.close()


app.include_router(api_router)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)
