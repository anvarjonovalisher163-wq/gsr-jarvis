"""CRM webhook test yuboruvchisi — haqiqiy CRM ulanmasdan oldin lidlar
dashboardini boshidan oxirigacha sinash uchun.

seed_leads.py bazaga to'g'ridan-to'g'ri yozadi. Bu skript esa ishlab turgan
backend'ga xuddi CRM kabi HTTP orqali yuboradi: X-CRM-Secret tekshiruvi,
JSON shakli, takroriy event_id, backfill — hammasi real yo'ldan o'tadi.
Shu bilan sherik CRM tomonini yozayotganda namunaviy so'rov ham bo'ladi.

Faqat standart kutubxona — venv'siz ham, istalgan kompyuterdan ishlaydi.

Ishlatish (backend/ ichida):
    python scripts/send_crm_events.py                       # lokal: http://127.0.0.1:8000
    python scripts/send_crm_events.py --leads 40 --delay 0.5  # dashboardda jonli kuzatish
    python scripts/send_crm_events.py --backfill 100        # eski lidlarni /backfill orqali
    python scripts/send_crm_events.py --url https://<domen> # VPS'dagi backend
    python scripts/send_crm_events.py --dry-run             # hech narsa yubormaydi, JSON chiqaradi

Kalit: --secret, yoki CRM_WEBHOOK_SECRET muhit o'zgaruvchisi, yoki .env fayli.

Yuborilgan lidlar "demo-" bilan boshlanadi, shuning uchun:
  * dashboard ularni "CRM ulangan" deb hisoblamaydi (demo ma'lumot belgisi chiqadi);
  * `python seed_leads.py --clear` ularni o'chiradi (u keyin o'rniga 120 ta
    oddiy demo lid yaratadi — seed_leads.py ning odatiy ishi).
"""
from __future__ import annotations

import argparse
import json
import os
import random
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

for _stream in (sys.stdout, sys.stderr):
    if hasattr(_stream, "reconfigure"):
        _stream.reconfigure(encoding="utf-8", errors="replace")

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
ENV_CANDIDATES = (REPO_ROOT / ".env", REPO_ROOT / "backend" / ".env")

# CRM sends local Tashkent time with an offset, per the contract in REJA.md.
TASHKENT = timezone(timedelta(hours=5))

NEW, CONTACTED, QUOTED, AWAITING, CALCULATING, WON, LOST = (
    "yangi",
    "boglanildi",
    "narx_aytildi",
    "javob_kutilmoqda",
    "xisoblashga_berildi",
    "mijoz_boldi",
    "yoqotildi",
)

# Real Meta ad set names (REJA.md) so ROI matching is exercised too.
SOURCES = ["Auditoriya 1", "Auditoriya 2", "Auditoriya 3", "instagram_organik", "tavsiya", "telegram"]
SOURCE_WEIGHTS = [20, 18, 14, 16, 18, 14]
REFERRERS = ["Akmal", "Dilshod", "Nodira", "Sardor"]

PATHS = [
    ([NEW], 10),
    ([NEW, CONTACTED], 16),
    ([NEW, CONTACTED, QUOTED], 18),
    ([NEW, CONTACTED, QUOTED, AWAITING], 14),
    ([NEW, CONTACTED, QUOTED, AWAITING, CALCULATING], 10),
    ([NEW, CONTACTED, QUOTED, AWAITING, CALCULATING, WON], 17),
    ([NEW, CONTACTED, QUOTED, LOST], 15),
]


# --- secret -----------------------------------------------------------------

def secret_from_env_file() -> str:
    for path in ENV_CANDIDATES:
        if not path.is_file():
            continue
        for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
            raw = line.strip()
            if raw.lower().startswith("export "):
                raw = raw[7:].strip()
            key, sep, value = raw.partition("=")
            if sep and key.strip() == "CRM_WEBHOOK_SECRET":
                return value.strip().strip('"').strip("'")
    return ""


# --- event builders -----------------------------------------------------------

def _iso(dt: datetime) -> str:
    return dt.astimezone(TASHKENT).isoformat(timespec="seconds")


def lead_lifecycle(rng: random.Random, run: str, crm_id: str, start: datetime) -> list[dict]:
    """All events one lead produces as it moves through the CRM funnel."""
    path = rng.choices([p for p, _ in PATHS], weights=[w for _, w in PATHS])[0]
    source = rng.choices(SOURCES, weights=SOURCE_WEIGHTS)[0]
    referral = rng.choice(REFERRERS) if source == "tavsiya" else None

    events, when, prev = [], start, ""
    for i, status in enumerate(path):
        if i:
            when += timedelta(days=rng.randint(0, 5), hours=rng.randint(1, 20))
        events.append(
            {
                "event": "lead.created" if i == 0 else "lead.stage_changed",
                "event_id": f"evt_{run}_{crm_id}_{i}",
                "occurred_at": _iso(when),
                "lead": {
                    "id": crm_id,
                    "created_at": _iso(start),
                    "status": status,
                    "previous_status": prev or None,
                    "source": source,
                    "referral_by": referral,
                    "deal_amount": round(rng.uniform(800, 9000), 2) if status == WON else None,
                },
            }
        )
        prev = status
    return events


def build_leads(rng, run, prefix, count, min_days, max_days, now) -> list[list[dict]]:
    leads = []
    for n in range(count):
        crm_id = f"{prefix}{run}-{n:03d}"
        start = now - timedelta(days=rng.randint(min_days, max_days), hours=rng.randint(0, 23))
        events = lead_lifecycle(rng, run, crm_id, start)
        # Never send an event "from the future" — clamp to now.
        for ev in events:
            if datetime.fromisoformat(ev["occurred_at"]) > now:
                ev["occurred_at"] = _iso(now)
        leads.append(events)
    return leads


# --- HTTP ---------------------------------------------------------------------

class Sender:
    def __init__(self, base_url: str, secret: str, dry_run: bool):
        self.base = base_url.rstrip("/")
        self.secret = secret
        self.dry_run = dry_run
        self.failures: list[str] = []

    def post(self, path: str, body: dict, secret: str | None = None) -> tuple[int, dict]:
        if self.dry_run:
            print(f"POST {path}\n{json.dumps(body, ensure_ascii=False, indent=2)}\n")
            return 200, {"result": "applied"}
        req = urllib.request.Request(
            self.base + path,
            data=json.dumps(body).encode(),
            method="POST",
            headers={
                "Content-Type": "application/json",
                "X-CRM-Secret": self.secret if secret is None else secret,
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                return resp.status, json.loads(resp.read() or b"{}")
        except urllib.error.HTTPError as e:
            if secret is None and e.code in (401, 503):
                # Our own secret was refused: every later request would fail too.
                sys.exit(f"✗ Backend kalitni rad etdi ({e.code}). Skriptdagi kalit backend'ning "
                         ".env faylidagi CRM_WEBHOOK_SECRET bilan bir xil bo'lishi kerak.")
            try:
                return e.code, json.loads(e.read() or b"{}")
            except ValueError:
                return e.code, {}
        except urllib.error.URLError as e:
            sys.exit(f"✗ Backend'ga ulanib bo'lmadi ({self.base}): {e.reason}\n"
                     "  Backend ishlayaptimi? uvicorn app.main:app --port 8000")

    def expect(self, label: str, path: str, body: dict, status: int,
               result: str | None = None, secret: str | None = None) -> dict:
        code, data = self.post(path, body, secret)
        if self.dry_run:
            return data
        ok = code == status and (result is None or data.get("result") == result)
        want = f"{status}" + (f" {result}" if result else "")
        got = f"{code} {data.get('result') or data.get('detail') or ''}".strip()
        print(f"  {'✓' if ok else '✗'} {label}: {got}" + ("" if ok else f"  (kutilgan: {want})"))
        if not ok:
            self.failures.append(label)
        return data


# --- scenario -----------------------------------------------------------------

def main() -> int:
    ap = argparse.ArgumentParser(description="CRM webhook'iga namunaviy hodisalar yuboradi.")
    ap.add_argument("--url", default="http://127.0.0.1:8000", help="backend manzili")
    ap.add_argument("--secret", default="", help="X-CRM-Secret (bo'sh bo'lsa env/.env dan)")
    ap.add_argument("--leads", type=int, default=25, help="webhook orqali yangi lidlar soni")
    ap.add_argument("--backfill", type=int, default=0, help="/backfill orqali eski lidlar soni")
    ap.add_argument("--delay", type=float, default=0.0, help="hodisalar orasidagi pauza, soniya")
    ap.add_argument("--prefix", default="demo-e2e-",
                    help="lead id prefiksi; 'demo-' bilan boshlansa demo deb hisoblanadi")
    ap.add_argument("--seed", type=int, default=None, help="takrorlanadigan natija uchun")
    ap.add_argument("--no-checks", action="store_true", help="xato holatlar tekshiruvini o'tkazib yuborish")
    ap.add_argument("--dry-run", action="store_true", help="yubormasdan JSON'ni chiqarish")
    args = ap.parse_args()

    secret = args.secret or os.environ.get("CRM_WEBHOOK_SECRET", "") or secret_from_env_file()
    if not secret and not args.dry_run:
        print("✗ CRM_WEBHOOK_SECRET topilmadi. .env ga yozing yoki --secret bilan bering.")
        return 2
    if not args.prefix.startswith("demo-"):
        print(f"⚠ Prefiks '{args.prefix}' — bu lidlar HAQIQIY CRM ma'lumoti deb hisoblanadi\n"
              "  va seed_leads.py --clear ularni o'chirmaydi.\n")

    rng = random.Random(args.seed)
    run = datetime.now(timezone.utc).strftime("%m%d%H%M%S")
    now = datetime.now(timezone.utc)
    s = Sender(args.url, secret, args.dry_run)
    print(f"Backend: {s.base}   run: {run}\n")

    # 1. Contract checks — the backend must reject bad input the same way
    #    it will for the real CRM.
    if not args.no_checks and not args.dry_run:
        print("1) Xato holatlar")
        probe = lead_lifecycle(rng, run, f"{args.prefix}{run}-probe", now)[0]
        s.expect("noto'g'ri kalit", "/api/crm/webhook", probe, 401, secret="notogri-kalit")
        bad = json.loads(json.dumps(probe))
        bad["lead"]["status"] = "qandaydir_status"
        s.expect("noma'lum status", "/api/crm/webhook", bad, 400)
        s.expect("lead.id yo'q", "/api/crm/webhook", {"event": "lead.created", "lead": {}}, 400)
        s.expect("noma'lum event", "/api/crm/webhook", {**probe, "event": "lead.qaynadi"}, 400)
        print()

    # 2. Backfill of older history in one batch, like the CRM's first sync.
    if args.backfill:
        print(f"2) Backfill: {args.backfill} ta eski lid")
        old = build_leads(rng, run, args.prefix + "bf-", args.backfill, 60, 300, now)
        batch = [ev for lead in old for ev in lead]
        for i in range(0, len(batch), 5000):
            chunk = batch[i:i + 5000]
            code, data = s.post("/api/crm/backfill", {"events": chunk})
            if not args.dry_run:
                ok = code == 200 and data.get("failed") == 0
                print(f"  {'✓' if ok else '✗'} {len(chunk)} hodisa → {code} "
                      f"applied={data.get('applied')} duplicate={data.get('duplicate')} "
                      f"failed={data.get('failed')}")
                if not ok:
                    s.failures.append("backfill")
                    for err in data.get("errors", []):
                        print("     ", err)
        print()

    # 3. Live webhook traffic: events from all leads interleaved in time
    #    order, the way a real CRM would emit them.
    print(f"3) Webhook: {args.leads} ta lid")
    fresh = build_leads(rng, run, args.prefix, args.leads, 0, 45, now)
    stream = sorted((ev for lead in fresh for ev in lead), key=lambda e: e["occurred_at"])
    counts = {"applied": 0, "other": 0}
    for ev in stream:
        code, data = s.post("/api/crm/webhook", ev)
        if code == 200 and data.get("result") == "applied":
            counts["applied"] += 1
        else:
            counts["other"] += 1
            if not args.dry_run:
                print(f"  ✗ {ev['event_id']}: {code} {data}")
        if args.delay:
            time.sleep(args.delay)
    if not args.dry_run:
        print(f"  {'✓' if not counts['other'] else '✗'} {counts['applied']}/{len(stream)} hodisa qabul qilindi")
        if counts["other"]:
            s.failures.append("webhook stream")
    print()

    # 4. Edge cases the CRM is allowed to produce.
    if stream and not args.dry_run:
        print("4) Maxsus holatlar")
        s.expect("takroriy event_id", "/api/crm/webhook", stream[0], 200, "duplicate")

        won = next((lead[-1] for lead in fresh if lead[-1]["lead"]["status"] == WON), None)
        if won:
            upd = json.loads(json.dumps(won))
            upd.update(event="lead.updated", event_id=won["event_id"] + "_upd", occurred_at=_iso(now))
            upd["lead"]["deal_amount"] = round(won["lead"]["deal_amount"] + 500, 2)
            upd["lead"]["previous_status"] = WON
            s.expect("lead.updated (summa o'zgardi)", "/api/crm/webhook", upd, 200, "applied")

        victim = fresh[-1][-1]
        dele = {"event": "lead.deleted", "event_id": victim["event_id"] + "_del",
                "occurred_at": _iso(now), "lead": {"id": victim["lead"]["id"]}}
        s.expect("lead.deleted", "/api/crm/webhook", dele, 200, "applied")
        s.expect("lead.deleted (noma'lum lid)", "/api/crm/webhook",
                 {**dele, "event_id": dele["event_id"] + "_x",
                  "lead": {"id": f"{args.prefix}{run}-yoq"}}, 200, "ignored")
        print()

    if args.dry_run:
        return 0
    if s.failures:
        print(f"✗ {len(s.failures)} ta tekshiruv o'tmadi: {', '.join(s.failures)}")
        return 1
    print("✓ Hammasi o'tdi. Dashboard → Lidlar bo'limini oching.")
    if args.prefix.startswith("demo-"):
        print("  Tozalash: python seed_leads.py --clear  (o'rniga 120 ta demo lid yaratadi)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
