from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from . import billing
from .config import get_settings
from .db import get_db
from .models import Dialog, User
from .telegram_auth import InitDataError, verify_init_data

settings = get_settings()


def get_or_create_user(db: Session, tg_user: dict) -> User:
    user = db.query(User).filter(User.tg_id == int(tg_user["id"])).one_or_none()
    if user is None:
        user = User(
            tg_id=int(tg_user["id"]),
            first_name=(tg_user.get("first_name") or "")[:128],
            username=(tg_user.get("username") or "")[:64],
            language_code=(tg_user.get("language_code") or "uz")[:8],
            timezone=settings.default_timezone,
            quests_done=[],
        )
        billing.start_trial(user)
        db.add(user)
        db.commit()
        db.refresh(user)
    else:
        changed = False
        for attr, key in (("first_name", "first_name"), ("username", "username")):
            val = (tg_user.get(key) or "")[:128]
            if val and getattr(user, attr) != val:
                setattr(user, attr, val)
                changed = True
        if changed:
            db.commit()
    billing.refresh_plan(db, user)
    return user


def current_user(
    x_telegram_init_data: str | None = Header(default=None),
    x_dev_user: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> User:
    if x_telegram_init_data:
        try:
            tg_user = verify_init_data(
                x_telegram_init_data, settings.bot_token, settings.init_data_max_age
            )
        except InitDataError as e:
            raise HTTPException(401, f"Telegram auth failed: {e}") from e
        return get_or_create_user(db, tg_user)
    if settings.dev_mode and x_dev_user and x_dev_user.isdigit():
        return get_or_create_user(db, {"id": int(x_dev_user), "first_name": "Dev"})
    raise HTTPException(401, "Riko faqat Telegram ichida ochiladi")


def own_dialog(db: Session, user: User, dialog_id: int) -> Dialog:
    d = db.get(Dialog, dialog_id)
    if not d or d.user_id != user.id:
        raise HTTPException(404, "Suhbat topilmadi")
    return d
