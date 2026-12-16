"""Sites and presentations: Claude writes one self-contained HTML file.

Pages are served at /s/<slug> under a CSP sandbox (see routers/public.py),
so a generated page runs in an opaque origin and can't touch Riko's API.
"""
import re
import secrets

from ..config import get_settings, load_prompt
from ..llm import claude

MAX_HTML = 600_000


class SiteError(RuntimeError):
    pass


def new_slug() -> str:
    return secrets.token_urlsafe(6).replace("_", "").replace("-", "")[:8].lower() or secrets.token_hex(4)


def _extract_html(text: str) -> str:
    m = re.search(r"```(?:html)?\s*(<!DOCTYPE.*?</html>)\s*```", text, re.S | re.I)
    if m:
        return m.group(1)
    start = text.lower().find("<!doctype")
    if start == -1:
        start = text.lower().find("<html")
    end = text.lower().rfind("</html>")
    if start == -1 or end == -1:
        raise SiteError("Model HTML qaytarmadi")
    return text[start:end + len("</html>")]


async def build(kind: str, title: str, brief: str) -> str:
    prompt_file = "presentation.txt" if kind == "presentation" else "site.txt"
    user_text = f"Sarlavha: {title}\n\nTopshiriq:\n{brief}"
    try:
        text = await claude.complete(
            get_settings().site_model, load_prompt(prompt_file), user_text,
            max_tokens=64000, effort="medium",
        )
    except claude.RefusedError as e:
        raise SiteError("Bu so'rov bo'yicha sahifa yaratib bo'lmaydi") from e
    html = _extract_html(text)
    if len(html) > MAX_HTML:
        raise SiteError("Sahifa juda katta chiqdi")
    return html


async def edit(kind: str, html: str, change: str) -> str:
    prompt_file = "presentation.txt" if kind == "presentation" else "site.txt"
    user_text = (
        "Mana mavjud sahifa:\n```html\n" + html + "\n```\n\n"
        f"Shu o'zgarishni kiriting va TO'LIQ yangilangan HTML faylni qaytaring:\n{change}"
    )
    try:
        text = await claude.complete(
            get_settings().site_model, load_prompt(prompt_file), user_text,
            max_tokens=64000, effort="medium",
        )
    except claude.RefusedError as e:
        raise SiteError("Bu o'zgarishni kiritib bo'lmaydi") from e
    out = _extract_html(text)
    if len(out) > MAX_HTML:
        raise SiteError("Sahifa juda katta chiqdi")
    return out
