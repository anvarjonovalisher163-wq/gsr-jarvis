"""Telegram bots that users build with Riko.

The user brings a token from @BotFather and describes the bot (a shop
assistant, an FAQ bot...). Riko turns the description into a system
prompt and answers the bot's chats with Claude. Each answer costs the
owner credits; bots sleep while the owner's plan is inactive.
"""
import logging
import secrets

from sqlalchemy.orm import Session

from .. import billing
from ..config import get_settings, load_prompt
from ..llm import claude
from ..models import Project, User
from . import crypto, tg

log = logging.getLogger(__name__)


class BotError(RuntimeError):
    pass


async def write_system_prompt(description: str, bot_name: str) -> str:
    try:
        return await claude.complete(
            get_settings().model_pro, load_prompt("bot_builder.txt"),
            f"Bot nomi: {bot_name}\n\nEgasining tavsifi:\n{description}",
            max_tokens=4000, effort="low",
        )
    except claude.RefusedError as e:
        raise BotError("Bunday bot yaratib bo'lmaydi") from e


async def connect(token: str) -> dict:
    """Validate a BotFather token; returns getMe result."""
    try:
        return await tg.call("getMe", token=token)
    except tg.TelegramError as e:
        raise BotError("Token noto'g'ri yoki bot o'chirilgan") from e


async def set_webhook(project: Project, token: str) -> None:
    base = get_settings().public_base_url.rstrip("/")
    await tg.call("setWebhook", token=token, url=f"{base}/ub/{project.id}",
                  secret_token=project.bot_secret, allowed_updates=["message"],
                  drop_pending_updates=True)


async def create(db: Session, user: User, token: str, description: str) -> Project:
    me = await connect(token)
    existing = db.query(Project).filter(Project.kind == "bot",
                                        Project.bot_username == me.get("username", "")).one_or_none()
    if existing and existing.user_id != user.id:
        raise BotError("Bu bot boshqa foydalanuvchiga ulangan")
    taken = billing.charge(db, user, billing.COSTS["bot_create"], "bot_create")
    try:
        prompt = await write_system_prompt(description, me.get("first_name", "Bot"))
    except Exception:
        billing.refund(db, user, taken, "bot_create")
        raise
    from .sites import new_slug

    project = existing or Project(user_id=user.id, kind="bot", slug=new_slug())
    project.title = me.get("first_name", "Bot")
    project.brief = description[:4000]
    project.bot_username = me.get("username", "")
    project.bot_token_enc = crypto.encrypt(token)
    project.bot_secret = secrets.token_urlsafe(24)
    project.system_prompt = prompt
    if not existing:
        db.add(project)
    db.commit()
    db.refresh(project)
    try:
        await set_webhook(project, token)
    except tg.TelegramError as e:
        raise BotError(f"Webhook o'rnatilmadi: {e}") from e
    billing.mark_quest(db, user, "bot")
    return project


async def disconnect(project: Project) -> None:
    try:
        await tg.call("deleteWebhook", token=crypto.decrypt(project.bot_token_enc))
    except (tg.TelegramError, RuntimeError) as e:
        log.warning("deleteWebhook for project %s failed: %s", project.id, e)


async def handle_update(db: Session, project: Project, update: dict) -> None:
    msg = update.get("message") or {}
    chat_id = (msg.get("chat") or {}).get("id")
    text = msg.get("text")
    if not chat_id or not text:
        return
    token = crypto.decrypt(project.bot_token_enc)
    owner = db.get(User, project.user_id)
    if owner is None:
        return
    billing.refresh_plan(db, owner)
    if not billing.plan_active(owner):
        await tg.send_message(chat_id, "Bot hozircha dam olmoqda. Keyinroq yozing 🙏", token=token)
        return
    if text.startswith("/start"):
        text = "Salom! O'zingni tanishtir va nima yordam bera olishingni qisqa ayt."
    try:
        taken = billing.charge(db, owner, billing.COSTS["bot_reply"], f"bot:{project.id}")
    except billing.InsufficientCredits:
        await tg.send_message(chat_id, "Bot hozircha javob bera olmaydi. Keyinroq yozing 🙏", token=token)
        return
    try:
        await tg.call("sendChatAction", token=token, chat_id=chat_id, action="typing")
        answer = await claude.complete(get_settings().model_lite, project.system_prompt, text[:4000],
                                       max_tokens=2000, effort="low")
    except Exception as e:  # noqa: BLE001
        log.exception("user bot %s failed: %s", project.id, e)
        billing.refund(db, owner, taken, "bot_reply")
        answer = "Kechirasiz, hozir javob bera olmadim. Birozdan keyin qayta yozing."
    await tg.send_message(chat_id, answer or "…", token=token)
