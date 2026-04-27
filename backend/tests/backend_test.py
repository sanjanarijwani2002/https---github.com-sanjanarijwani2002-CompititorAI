"""Backend API tests for Pulse Desk Competitor Monitoring."""
import os
import re
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://market-pulse-daily-8.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="session")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---------- Health ----------
class TestHealth:
    def test_root(self, client):
        r = client.get(f"{API}/", timeout=15)
        assert r.status_code == 200
        body = r.json()
        assert body.get("service") == "Pulse Desk"
        assert body.get("status") == "ok"


# ---------- Competitors CRUD ----------
class TestCompetitors:
    def test_list_seeded(self, client):
        r = client.get(f"{API}/competitors", timeout=15)
        assert r.status_code == 200
        comps = r.json()
        names = {c["name"] for c in comps}
        assert {"Notion", "Linear", "Figma"}.issubset(names), f"expected Notion/Linear/Figma in {names}"
        assert len(comps) >= 3

    def test_create_update_delete(self, client):
        # Create
        payload = {
            "name": "TEST_Slack",
            "tagline": "Where work happens",
            "website": "https://slack.com",
            "logo_url": "https://logo.clearbit.com/slack.com",
            "tracked_pages": [{"url": "https://slack.com/pricing", "label": "Pricing"}],
            "social_handles": [],
            "active": True,
        }
        r = client.post(f"{API}/competitors", json=payload, timeout=15)
        assert r.status_code == 200, r.text
        created = r.json()
        cid = created["id"]
        assert created["name"] == "TEST_Slack"

        # GET single
        r = client.get(f"{API}/competitors/{cid}", timeout=15)
        assert r.status_code == 200
        assert r.json()["id"] == cid

        # PATCH
        r = client.patch(f"{API}/competitors/{cid}", json={"tagline": "Updated tagline"}, timeout=15)
        assert r.status_code == 200, r.text
        assert r.json()["tagline"] == "Updated tagline"

        # Confirm via GET list
        r = client.get(f"{API}/competitors", timeout=15)
        match = [c for c in r.json() if c["id"] == cid]
        assert match and match[0]["tagline"] == "Updated tagline"

        # DELETE
        r = client.delete(f"{API}/competitors/{cid}", timeout=15)
        assert r.status_code == 200
        assert r.json().get("deleted") is True

        # Verify gone
        r = client.get(f"{API}/competitors/{cid}", timeout=15)
        assert r.status_code == 404


# ---------- Snapshots ----------
class TestSnapshots:
    def test_snapshots_for_seeded(self, client):
        r = client.get(f"{API}/competitors", timeout=15)
        comps = r.json()
        assert comps
        cid = comps[0]["id"]
        r = client.get(f"{API}/competitors/{cid}/snapshots", timeout=15)
        assert r.status_code == 200
        # Snapshots may be empty pre-run; just assert list type.
        assert isinstance(r.json(), list)


# ---------- Digests ----------
class TestDigests:
    def test_list(self, client):
        r = client.get(f"{API}/digests", timeout=15)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_latest_seeded(self, client):
        r = client.get(f"{API}/digests/latest", timeout=15)
        assert r.status_code == 200
        d = r.json()
        assert d is not None, "expected a seeded latest digest"
        assert "headline" in d
        assert isinstance(d.get("entries"), list)
        assert len(d["entries"]) >= 1
        assert "total_changes" in d
        assert isinstance(d["total_changes"], int)

    def test_digest_by_date(self, client):
        r = client.get(f"{API}/digests/latest", timeout=15)
        d = r.json()
        date = d["date"]
        assert re.match(r"^\d{4}-\d{2}-\d{2}$", date)
        r2 = client.get(f"{API}/digests/{date}", timeout=15)
        assert r2.status_code == 200
        assert r2.json()["date"] == date

    def test_digest_by_date_404(self, client):
        r = client.get(f"{API}/digests/1999-01-01", timeout=15)
        assert r.status_code == 404


# ---------- Scheduler ----------
class TestScheduler:
    def test_status(self, client):
        r = client.get(f"{API}/scheduler/status", timeout=15)
        assert r.status_code == 200
        body = r.json()
        assert body.get("active") is True
        assert body.get("cron") == "0 9 * * *"
        assert body.get("next_run")


# ---------- Settings ----------
class TestSettings:
    def test_get_and_patch(self, client):
        r = client.get(f"{API}/settings", timeout=15)
        assert r.status_code == 200
        s = r.json()
        assert "id" in s

        # Patch email + whatsapp
        new_email = "TEST_morning@pulsedesk.dev"
        new_wa = "+15555550100"
        r = client.patch(
            f"{API}/settings",
            json={"id": "global", "email": new_email, "whatsapp": new_wa},
            timeout=15,
        )
        assert r.status_code == 200, r.text
        s2 = r.json()
        assert s2["email"] == new_email
        assert s2["whatsapp"] == new_wa

        # Verify persisted via GET
        r3 = client.get(f"{API}/settings", timeout=15)
        s3 = r3.json()
        assert s3["email"] == new_email
        assert s3["whatsapp"] == new_wa


# ---------- Run-Now (long pipeline) ----------
class TestRunNow:
    def test_run_now_pipeline(self, client):
        # 30-90s pipeline; allow 180s buffer
        r = client.post(f"{API}/run-now", timeout=180)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d.get("status") == "completed"
        assert isinstance(d.get("entries"), list)
        assert len(d["entries"]) >= 1
        # Headline must be a non-empty string
        assert isinstance(d.get("headline"), str) and len(d["headline"]) > 0
        # total_changes is an int >= 0
        assert isinstance(d.get("total_changes"), int)

        # After run, snapshots should exist for each competitor
        comps = client.get(f"{API}/competitors", timeout=15).json()
        for c in comps[:1]:  # check at least one
            snaps = client.get(f"{API}/competitors/{c['id']}/snapshots", timeout=15).json()
            assert isinstance(snaps, list)
            assert len(snaps) >= 1
