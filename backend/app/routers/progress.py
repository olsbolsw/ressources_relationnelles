from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Resource, User, UserResourceProgress

router = APIRouter()


class ProgressRowOut(BaseModel):
    resource_id: int
    title: str
    slug: str
    is_favourite: bool
    exploited: bool | None
    bookmarked: bool

    model_config = {"from_attributes": True}


class ProgressPatch(BaseModel):
    is_favourite: bool | None = None
    exploited: bool | None = None
    bookmarked: bool | None = None


@router.get("/dashboard", response_model=list[ProgressRowOut])
def progress_dashboard(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    stmt = select(UserResourceProgress).where(UserResourceProgress.user_id == user.id)
    rows = list(db.execute(stmt).scalars().all())
    out: list[ProgressRowOut] = []
    for p in rows:
        r = db.get(Resource, p.resource_id)
        if not r:
            continue
        out.append(
            ProgressRowOut(
                resource_id=r.id,
                title=r.title,
                slug=r.slug,
                is_favourite=p.is_favourite,
                exploited=p.exploited,
                bookmarked=p.bookmarked,
            )
        )
    return out


@router.patch("/resource/{resource_id}", response_model=ProgressRowOut)
def upsert_progress(
    resource_id: int,
    payload: ProgressPatch,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    r = db.get(Resource, resource_id)
    if not r:
        raise HTTPException(status_code=404, detail="Resource not found")
    row = db.execute(
        select(UserResourceProgress).where(
            UserResourceProgress.user_id == user.id,
            UserResourceProgress.resource_id == resource_id,
        )
    ).scalar_one_or_none()
    if not row:
        row = UserResourceProgress(user_id=user.id, resource_id=resource_id)
        db.add(row)
    if payload.is_favourite is not None:
        row.is_favourite = payload.is_favourite
    if payload.exploited is not None:
        row.exploited = payload.exploited
    if payload.bookmarked is not None:
        row.bookmarked = payload.bookmarked
    db.commit()
    db.refresh(row)
    return ProgressRowOut(
        resource_id=r.id,
        title=r.title,
        slug=r.slug,
        is_favourite=row.is_favourite,
        exploited=row.exploited,
        bookmarked=row.bookmarked,
    )
