import os
import sys
import tempfile
from pathlib import Path

_tmp = tempfile.mkdtemp(prefix="riko-test-")
os.environ.update({
    "DATABASE_URL": f"sqlite:///{_tmp}/test.db",
    "BOT_TOKEN": "123456:TEST-token",
    "BOT_USERNAME": "riko_test_bot",
    "WEBHOOK_SECRET": "hook-secret",
    "PUBLIC_BASE_URL": "https://riko.test",
    "ENCRYPTION_KEY": "q1k5QqZ3gKzZ8n8l7mZb1p6xW3cJ3z0cJm7l2sU1b0A=",
    "ANTHROPIC_API_KEY": "test",
    "DEV_MODE": "false",
    "RIKO_NO_SCHEDULER": "1",
})
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import json  # noqa: E402
import time  # noqa: E402

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.db import Base, SessionLocal, engine, init_db  # noqa: E402
from app.telegram_auth import sign_init_data  # noqa: E402


@pytest.fixture(autouse=True)
def fresh_db():
    init_db()
    yield
    Base.metadata.drop_all(engine)


@pytest.fixture
def db():
    s = SessionLocal()
    yield s
    s.close()


@pytest.fixture
def client():
    from app.main import app

    with TestClient(app) as c:
        yield c


def init_data(tg_id: int = 777, first_name: str = "Ali", auth_date: int | None = None) -> str:
    fields = {
        "auth_date": str(auth_date or int(time.time())),
        "query_id": "AAH",
        "user": json.dumps({"id": tg_id, "first_name": first_name, "username": "ali"}),
    }
    return sign_init_data(fields, os.environ["BOT_TOKEN"])


@pytest.fixture
def auth():
    return {"X-Telegram-Init-Data": init_data()}
