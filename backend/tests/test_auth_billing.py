from datetime import timedelta

import pytest

from app import billing
from app.deps import get_or_create_user
from app.models import utcnow
from app.routers.payments import handle_successful_payment, make_payload
from conftest import init_data


def test_valid_init_data_creates_trial_user(client, auth):
    r = client.get("/api/me", headers=auth)
    assert r.status_code == 200
    me = r.json()
    assert me["plan"] == "trial" and me["credits"] == 40 and me["plan_active"]
    assert [m["key"] for m in me["models"] if not m["locked"]] == ["lite"]


def test_tampered_and_expired_init_data_rejected(client):
    bad = init_data().replace("Ali", "Bob")
    assert client.get("/api/me", headers={"X-Telegram-Init-Data": bad}).status_code == 401
    old = init_data(auth_date=1_000_000)
    assert client.get("/api/me", headers={"X-Telegram-Init-Data": old}).status_code == 401
    assert client.get("/api/me", headers={"X-Dev-User": "5"}).status_code == 401  # dev mode off


def test_charge_plan_first_then_extra_and_refund(db):
    u = get_or_create_user(db, {"id": 1})
    u.extra_credits = 10
    db.commit()
    taken = billing.charge(db, u, 45, "x")
    assert taken == (40, 5) and u.plan_credits == 0 and u.extra_credits == 5
    with pytest.raises(billing.InsufficientCredits):
        billing.charge(db, u, 6, "x")
    billing.refund(db, u, taken, "x")
    assert (u.plan_credits, u.extra_credits) == (40, 10)


def test_plan_expiry_drops_plan_credits_only(db):
    u = get_or_create_user(db, {"id": 2})
    u.extra_credits = 7
    u.plan_until = utcnow() - timedelta(minutes=1)
    db.commit()
    billing.refresh_plan(db, u)
    assert u.plan == "none" and u.plan_credits == 0 and u.extra_credits == 7
    assert billing.allowed_models(u) == ("lite",)


def test_stars_payment_grants_once_and_checks_amount(db):
    u = get_or_create_user(db, {"id": 3})
    sp = {"currency": "XTR", "total_amount": 250, "invoice_payload": make_payload("basic", u),
          "telegram_payment_charge_id": "ch1"}
    user, msg = handle_successful_payment(db, sp)
    assert user and u.plan == "basic" and u.plan_credits == 340
    assert handle_successful_payment(db, sp) == (None, "")          # replay ignored
    assert u.plan_credits == 340
    cheap = {**sp, "total_amount": 1, "telegram_payment_charge_id": "ch2"}
    assert handle_successful_payment(db, cheap) == (None, "")       # wrong amount ignored
    pack = {"currency": "XTR", "total_amount": 60, "invoice_payload": make_payload("pack_250", u),
            "telegram_payment_charge_id": "ch3"}
    handle_successful_payment(db, pack)
    assert u.extra_credits == 250


def test_model_switch_respects_plan(client, auth):
    assert client.patch("/api/me", json={"model_key": "max"}, headers=auth).status_code == 403
    assert client.patch("/api/me", json={"timezone": "Europe/Moscow"}, headers=auth).json()["timezone"] == "Europe/Moscow"


def test_quest_reward(client, auth, db):
    client.get("/api/me", headers=auth)
    assert client.post("/api/quests/claim", headers=auth).status_code == 400
    u = get_or_create_user(db, {"id": 777})
    u.quests_done = list(billing.QUESTS)
    db.commit()
    r = client.post("/api/quests/claim", headers=auth)
    assert r.status_code == 200 and r.json()["me"]["credits"] == 140
    assert client.post("/api/quests/claim", headers=auth).status_code == 400
