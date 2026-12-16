import json

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..db import SessionLocal, get_db
from ..deps import current_user, own_dialog
from ..llm import agent
from ..models import Dialog, Message, User

router = APIRouter(prefix="/api/dialogs", tags=["chat"])


def dialog_out(d: Dialog) -> dict:
    return {"id": d.id, "title": d.title, "source": d.source,
            "updated_at": d.updated_at.isoformat(), "created_at": d.created_at.isoformat()}


@router.get("")
def list_dialogs(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = (db.query(Dialog).filter(Dialog.user_id == user.id)
            .order_by(Dialog.updated_at.desc()).limit(100).all())
    return [dialog_out(d) for d in rows]


@router.post("")
def create_dialog(user: User = Depends(current_user), db: Session = Depends(get_db)):
    d = Dialog(user_id=user.id)
    db.add(d)
    db.commit()
    return dialog_out(d)


@router.delete("/{dialog_id}")
def delete_dialog(dialog_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    d = own_dialog(db, user, dialog_id)
    db.query(Message).filter(Message.dialog_id == d.id).delete()
    db.delete(d)
    db.commit()
    return {"ok": True}


@router.get("/{dialog_id}/messages")
def messages(dialog_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    d = own_dialog(db, user, dialog_id)
    rows = (db.query(Message).filter(Message.dialog_id == d.id, Message.visible)
            .order_by(Message.id).all())
    return {"dialog": dialog_out(d),
            "messages": [{"id": m.id, "role": m.role, "text": m.text, "attachments": m.attachments,
                          "at": m.created_at.isoformat()} for m in rows]}


class Send(BaseModel):
    text: str = Field(min_length=1, max_length=8000)


@router.post("/{dialog_id}/send")
async def send(dialog_id: int, body: Send, user: User = Depends(current_user),
               db: Session = Depends(get_db)):
    own_dialog(db, user, dialog_id)
    user_id = user.id

    async def stream():
        # own session: the request-scoped one closes when the handler returns
        s = SessionLocal()
        try:
            u = s.get(User, user_id)
            d = s.get(Dialog, dialog_id)
            async for ev in agent.run_turn(s, u, d, body.text):
                yield f"data: {json.dumps(ev, ensure_ascii=False)}\n\n"
        except Exception:  # noqa: BLE001
            agent.log.exception("chat stream crashed")
            yield f"data: {json.dumps({'type': 'error', 'message': 'Ichki xatolik'})}\n\n"
        finally:
            s.close()

    if not body.text.strip():
        raise HTTPException(400, "Bo'sh xabar")
    return StreamingResponse(stream(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})
