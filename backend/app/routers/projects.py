from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from .. import billing
from ..config import get_settings
from ..db import get_db
from ..deps import current_user
from ..models import Project, User, utcnow
from ..services import sites, userbots

router = APIRouter(prefix="/api/projects", tags=["projects"])


def project_out(p: Project) -> dict:
    base = get_settings().public_base_url.rstrip("/")
    return {"id": p.id, "kind": p.kind, "title": p.title, "brief": p.brief,
            "url": f"https://t.me/{p.bot_username}" if p.kind == "bot" else f"{base}/s/{p.slug}",
            "bot_username": p.bot_username, "updated_at": p.updated_at.isoformat()}


def own(db: Session, user: User, project_id: int) -> Project:
    p = db.get(Project, project_id)
    if not p or p.user_id != user.id:
        raise HTTPException(404, "Loyiha topilmadi")
    return p


@router.get("")
def list_projects(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.query(Project).filter(Project.user_id == user.id).order_by(Project.updated_at.desc()).all()
    return [project_out(p) for p in rows]


class SiteCreate(BaseModel):
    kind: Literal["site", "presentation"] = "site"
    title: str = Field(min_length=1, max_length=200)
    brief: str = Field(min_length=10, max_length=8000)


@router.post("/site")
async def create_site(body: SiteCreate, user: User = Depends(current_user), db: Session = Depends(get_db)):
    taken = billing.charge(db, user, billing.COSTS["site"], "site")
    try:
        html = await sites.build(body.kind, body.title, body.brief)
    except Exception as e:
        billing.refund(db, user, taken, "site")
        raise HTTPException(502, str(e) if isinstance(e, sites.SiteError) else "Sayt yasalmadi") from e
    p = Project(user_id=user.id, kind=body.kind, title=body.title, slug=sites.new_slug(),
                brief=body.brief, html=html)
    db.add(p)
    db.commit()
    billing.mark_quest(db, user, body.kind)
    return project_out(p)


class SiteEdit(BaseModel):
    change: str = Field(min_length=3, max_length=4000)


@router.post("/{project_id}/edit")
async def edit_site(project_id: int, body: SiteEdit, user: User = Depends(current_user),
                    db: Session = Depends(get_db)):
    p = own(db, user, project_id)
    if p.kind not in ("site", "presentation"):
        raise HTTPException(400, "Bu sayt emas")
    taken = billing.charge(db, user, billing.COSTS["site_edit"], "site_edit")
    try:
        p.html = await sites.edit(p.kind, p.html, body.change)
    except Exception as e:
        billing.refund(db, user, taken, "site_edit")
        raise HTTPException(502, str(e) if isinstance(e, sites.SiteError) else "O'zgartirib bo'lmadi") from e
    p.updated_at = utcnow()
    db.commit()
    return project_out(p)


class BotCreate(BaseModel):
    token: str = Field(min_length=20, max_length=100, pattern=r"^\d+:[A-Za-z0-9_-]+$")
    description: str = Field(min_length=20, max_length=4000)


@router.post("/bot")
async def create_bot(body: BotCreate, user: User = Depends(current_user), db: Session = Depends(get_db)):
    try:
        p = await userbots.create(db, user, body.token, body.description)
    except userbots.BotError as e:
        raise HTTPException(400, str(e)) from e
    return project_out(p)


@router.delete("/{project_id}")
async def delete_project(project_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    p = own(db, user, project_id)
    if p.kind == "bot":
        await userbots.disconnect(p)
    db.delete(p)
    db.commit()
    return {"ok": True}
