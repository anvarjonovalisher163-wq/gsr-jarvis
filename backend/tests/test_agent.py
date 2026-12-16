"""Agent loop with a scripted fake Anthropic client (no network)."""
import asyncio

from anthropic.types.beta import BetaMessage

from app.deps import get_or_create_user
from app.llm import agent, claude
from app.models import Dialog, Message, Reminder


def msg(content, stop="end_turn"):
    return BetaMessage.model_validate({
        "id": "msg_x", "type": "message", "role": "assistant", "model": "claude-haiku-5-5",
        "content": content, "stop_reason": stop, "stop_sequence": None,
        "usage": {"input_tokens": 1, "output_tokens": 1},
    })


class FakeStream:
    def __init__(self, final):
        self.final = final

    async def __aenter__(self):
        return self

    async def __aexit__(self, *a):
        return False

    def __aiter__(self):
        async def gen():
            for b in self.final.content:
                if b.type == "text":
                    yield type("E", (), {"type": "content_block_delta",
                                         "delta": type("D", (), {"type": "text_delta", "text": b.text})()})()
        return gen()

    async def get_final_message(self):
        return self.final


class FakeClient:
    def __init__(self, script):
        self.script = list(script)
        self.requests = []
        outer = self

        class Msgs:
            def stream(self, **kw):
                outer.requests.append(kw)
                return FakeStream(outer.script.pop(0))

        self.beta = type("B", (), {"messages": Msgs()})()


def run(db, user, dialog, text):
    async def go():
        return [ev async for ev in agent.run_turn(db, user, dialog, text)]
    return asyncio.run(go())


def setup(db, monkeypatch, script):
    fake = FakeClient(script)
    monkeypatch.setattr(claude, "client", lambda: fake)
    u = get_or_create_user(db, {"id": 50})
    d = Dialog(user_id=u.id)
    db.add(d)
    db.commit()
    return fake, u, d


def test_tool_call_then_answer(db, monkeypatch):
    when = "2031-05-01T09:00"
    fake, u, d = setup(db, monkeypatch, [
        msg([{"type": "text", "text": "Qo'yaman."},
             {"type": "tool_use", "id": "tu1", "name": "set_reminder",
              "input": {"text": "Dori ich", "first_run_local": when}}], stop="tool_use"),
        msg([{"type": "text", "text": "Tayyor, ertaga 9:00 da eslataman."}]),
    ])
    events = run(db, u, d, "ertaga 9 da dori ichishni eslat")
    text = "".join(e["delta"] for e in events if e["type"] == "text")
    assert "Tayyor" in text and events[-1]["type"] == "done"
    assert any(e["type"] == "tool" and e["status"] == "done" for e in events)
    assert db.query(Reminder).filter(Reminder.user_id == u.id).count() == 1
    assert u.plan_credits == 39                                     # one lite chat turn

    # second request replays history append-only: user, system note, assistant(tool_use), tool_result
    second = fake.requests[1]["messages"]
    assert [m["role"] for m in second] == ["user", "system", "assistant", "user"]
    assert second[3]["content"][0]["tool_use_id"] == "tu1"
    assert second[:3] == fake.requests[0]["messages"] + [second[2]]
    tools = {t["name"] for t in fake.requests[0]["tools"]}
    assert {"set_reminder", "build_site", "web_search"} <= tools


def test_invalid_tool_input_returns_error_result(db, monkeypatch):
    fake, u, d = setup(db, monkeypatch, [
        msg([{"type": "tool_use", "id": "tu1", "name": "generate_image", "input": {"prompt": 5}}], stop="tool_use"),
        msg([{"type": "text", "text": "Uzr."}]),
    ])
    run(db, u, d, "rasm chiz")
    result = fake.requests[1]["messages"][-1]["content"][0]
    assert result["is_error"] and "invalid input" in result["content"]
    assert u.plan_credits == 39                                     # image never charged


def test_refusal_closes_turn_so_next_turn_is_valid(db, monkeypatch):
    fake, u, d = setup(db, monkeypatch, [
        msg([], stop="refusal"),
        msg([{"type": "text", "text": "Salom!"}]),
    ])
    ev = run(db, u, d, "yomon narsa")
    assert any(e["type"] == "error" for e in ev)
    run(db, u, d, "salom")
    roles = [m["role"] for m in fake.requests[1]["messages"]]
    assert roles == ["user", "system", "assistant", "user", "system"]
    visible = db.query(Message).filter(Message.dialog_id == d.id, Message.visible).all()
    assert [m.text for m in visible] == ["yomon narsa", "salom", "Salom!"]


def test_no_credits_stops_before_model(db, monkeypatch):
    fake, u, d = setup(db, monkeypatch, [])
    u.plan_credits = 0
    db.commit()
    ev = run(db, u, d, "salom")
    assert ev[0]["type"] == "error" and fake.requests == []
