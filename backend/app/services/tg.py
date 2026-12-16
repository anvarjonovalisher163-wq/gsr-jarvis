"""Minimal Telegram Bot API client (main bot and user-built bots)."""
import logging

import httpx

from ..config import get_settings

log = logging.getLogger(__name__)
API = "https://api.telegram.org"


class TelegramError(RuntimeError):
    pass


async def call(method: str, token: str | None = None, **params) -> dict | list | bool:
    token = token or get_settings().bot_token
    if not token:
        raise TelegramError("BOT_TOKEN is not set")
    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.post(f"{API}/bot{token}/{method}", json=params)
    data = r.json()
    if not data.get("ok"):
        raise TelegramError(data.get("description") or f"{method} failed")
    return data["result"]


async def send_message(chat_id: int, text: str, token: str | None = None, **extra) -> None:
    # Telegram caps a message at 4096 chars
    for i in range(0, max(len(text), 1), 4000):
        try:
            await call("sendMessage", token=token, chat_id=chat_id, text=text[i:i + 4000], **extra)
        except TelegramError as e:
            log.warning("sendMessage to %s failed: %s", chat_id, e)
            return
