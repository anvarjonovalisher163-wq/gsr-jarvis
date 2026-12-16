"""Image generation (OpenAI image API), saved under media/ and served by the app."""
import base64
import logging
import uuid

import httpx

from ..config import MEDIA_DIR, get_settings

log = logging.getLogger(__name__)

SIZES = {"square": "1024x1024", "portrait": "1024x1536", "landscape": "1536x1024"}


class ImageError(RuntimeError):
    pass


async def generate(prompt: str, aspect: str = "square") -> str:
    """Return the public URL of a new image, or raise ImageError."""
    s = get_settings()
    if not s.openai_api_key:
        raise ImageError("Rasm generatsiyasi sozlanmagan (OPENAI_API_KEY yo'q)")
    try:
        async with httpx.AsyncClient(timeout=180) as client:
            r = await client.post(
                "https://api.openai.com/v1/images/generations",
                headers={"Authorization": f"Bearer {s.openai_api_key}"},
                json={
                    "model": s.image_model,
                    "prompt": prompt,
                    "size": SIZES.get(aspect, SIZES["square"]),
                    "quality": s.image_quality,
                    "n": 1,
                },
            )
        data = r.json()
    except (httpx.HTTPError, ValueError) as e:
        log.error("image request failed: %s", e)
        raise ImageError("Rasm xizmatiga ulanib bo'lmadi") from e
    if "error" in data:
        log.error("image API error: %s", data["error"])
        msg = (data["error"] or {}).get("message", "")
        if "safety" in msg.lower() or "policy" in msg.lower():
            raise ImageError("Bu so'rov bo'yicha rasm chizib bo'lmaydi (xavfsizlik qoidalari)")
        raise ImageError("Rasm yaratilmadi")
    try:
        raw = base64.b64decode(data["data"][0]["b64_json"])
    except (KeyError, IndexError, TypeError) as e:
        raise ImageError("Rasm javobi noto'g'ri") from e
    out = MEDIA_DIR / "img"
    out.mkdir(parents=True, exist_ok=True)
    name = f"{uuid.uuid4().hex}.png"
    (out / name).write_bytes(raw)
    return f"{s.public_base_url.rstrip('/')}/media/img/{name}"
