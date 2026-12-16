from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import current_user
from ..models import Reminder, User
from ..services import reminders

router = APIRouter(prefix="/api/reminders", tags=["reminders"])


@router.get("")
def list_reminders(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = (db.query(Reminder).filter(Reminder.user_id == user.id, Reminder.active)
            .order_by(Reminder.next_run_at).all())
    return [reminders.describe(r, user) for r in rows]


class Create(BaseModel):
    text: str = Field(min_length=1, max_length=2000)
    first_run_local: str
    repeat: Literal["none", "hourly", "daily", "weekly", "interval"] = "none"
    interval_minutes: int | None = None
    mode: Literal["text", "agent"] = "text"


@router.post("")
def create(body: Create, user: User = Depends(current_user), db: Session = Depends(get_db)):
    try:
        r = reminders.create(db, user, body.text, body.first_run_local, body.repeat,
                             body.interval_minutes, body.mode)
    except reminders.ReminderError as e:
        raise HTTPException(400, str(e)) from e
    return reminders.describe(r, user)


@router.delete("/{reminder_id}")
def cancel(reminder_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    r = db.get(Reminder, reminder_id)
    if not r or r.user_id != user.id:
        raise HTTPException(404, "Topilmadi")
    r.active = False
    db.commit()
    return {"ok": True}
