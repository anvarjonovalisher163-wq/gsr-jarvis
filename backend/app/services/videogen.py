"""Video generation through Replicate (async job + polling).

Replicate hosts many text-to-video models; the model is chosen with
VIDEO_MODEL (owner/name). Finished files are downloaded, because
Replicate's output links expire.
"""
import logging
import uuid

import httpx

from ..config import MEDIA_DIR, get_settings

log = logging.getLogger(__name__)
API = "https://api.replicate.com/v1"


class VideoError(RuntimeError):
    pass


def _headers() -> dict:
    token = get_settings().replicate_api_token
    if not token:
        raise VideoError("Video generatsiyasi sozlanmagan (REPLICATE_API_TOKEN yo'q)")
    return {"Authorization": f"Bearer {token}"}


async def start(prompt: str) -> str:
    """Start a job; returns the provider job id."""
    s = get_settings()
    async with httpx.AsyncClient(timeout=60) as client:
        r = await client.post(
            f"{API}/models/{s.video_model}/predictions",
            headers=_headers(),
            json={"input": {"prompt": prompt}},
        )
    if r.status_code >= 400:
        log.error("replicate start failed %s: %s", r.status_code, r.text[:300])
        raise VideoError("Video navbatga qo'yilmadi")
    return r.json()["id"]


async def poll(job_id: str) -> tuple[str, str]:
    """Return (status, url_or_error). status: pending | done | failed."""
    async with httpx.AsyncClient(timeout=60) as client:
        r = await client.get(f"{API}/predictions/{job_id}", headers=_headers())
        data = r.json()
        status = data.get("status")
        if status in ("starting", "processing"):
            return "pending", ""
        if status != "succeeded":
            return "failed", str(data.get("error") or status)
        output = data.get("output")
        src = output[0] if isinstance(output, list) else output
        if not isinstance(src, str):
            return "failed", "no output"
        video = await client.get(src, follow_redirects=True, timeout=300)
    out = MEDIA_DIR / "video"
    out.mkdir(parents=True, exist_ok=True)
    name = f"{uuid.uuid4().hex}.mp4"
    (out / name).write_bytes(video.content)
    return "done", f"{get_settings().public_base_url.rstrip('/')}/media/video/{name}"
