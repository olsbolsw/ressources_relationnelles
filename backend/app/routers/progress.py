from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Resource, ResourceParticipant, User, UserResourceProgress
from app.schemas import ParticipationOut, ProgressDashboardOut, ProgressOut, ProgressRowOut, ProgressUpdate

router = APIRouter()


def _row_out(db: Session, p: UserResourceProgress) -> ProgressRowOut:
    r = db.get(Resource, p.resource_id)
    if not r:
        raise HTTPException(status_code=404, detail="Resource not found")
    return ProgressRowOut(
        resource_id=r.id,
        title=r.title,
        slug=r.slug,
        resource_type=r.resource_type,
        is_favourite=p.is_favourite,
        exploited=p.exploited,
        bookmarked=p.bookmarked,
    )


def _get_or_create_row(db: Session, user_id: int, resource_id: int) -> UserResourceProgress:
    row = db.execute(
        select(UserResourceProgress).where(
            UserResourceProgress.user_id == user_id,
            UserResourceProgress.resource_id == resource_id,
        )
    ).scalar_one_or_none()
    if not row:
        row = UserResourceProgress(user_id=user_id, resource_id=resource_id)
        db.add(row)
        db.commit()
        db.refresh(row)
    return row


@router.get("/resource/{resource_id}", response_model=ProgressOut)
def get_progress(
    resource_id: int,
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
        return ProgressOut(resource_id=resource_id, is_favourite=False, exploited=None, bookmarked=False)
    return ProgressOut(
        resource_id=resource_id,
        is_favourite=row.is_favourite,
        exploited=row.exploited,
        bookmarked=row.bookmarked,
    )


@router.get("/dashboard", response_model=ProgressDashboardOut)
def progress_dashboard(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    stmt = select(UserResourceProgress).where(
        UserResourceProgress.user_id == user.id,
        or_(
            UserResourceProgress.is_favourite.is_(True),
            UserResourceProgress.bookmarked.is_(True),
            UserResourceProgress.exploited.isnot(None),
        ),
    )
    rows = list(db.execute(stmt).scalars().all())
    favourites: list[ProgressRowOut] = []
    exploited: list[ProgressRowOut] = []
    not_exploited: list[ProgressRowOut] = []
    bookmarked: list[ProgressRowOut] = []
    for p in rows:
        out = _row_out(db, p)
        if p.is_favourite:
            favourites.append(out)
        if p.exploited is True:
            exploited.append(out)
        elif p.exploited is False:
            not_exploited.append(out)
        if p.bookmarked:
            bookmarked.append(out)
    part_rows = list(
        db.execute(
            select(ResourceParticipant, Resource, User)
            .join(Resource, ResourceParticipant.resource_id == Resource.id)
            .join(User, Resource.author_id == User.id)
            .where(
                ResourceParticipant.user_id == user.id,
                Resource.author_id != user.id,
            )
            .order_by(ResourceParticipant.created_at.desc())
        ).all()
    )
    participations = [
        ParticipationOut(
            resource_id=r.id,
            title=r.title,
            slug=r.slug,
            resource_type=r.resource_type,
            author_name=author.full_name or author.email,
            invited_at=p.created_at,
        )
        for p, r, author in part_rows
    ]

    return ProgressDashboardOut(
        favourites=favourites,
        exploited=exploited,
        not_exploited=not_exploited,
        bookmarked=bookmarked,
        participations=participations,
    )


@router.patch("/resource/{resource_id}", response_model=ProgressRowOut)
def upsert_progress(
    resource_id: int,
    payload: ProgressUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    r = db.get(Resource, resource_id)
    if not r:
        raise HTTPException(status_code=404, detail="Resource not found")
    row = _get_or_create_row(db, user.id, resource_id)
    data = payload.model_dump(exclude_unset=True)
    if "is_favourite" in data:
        row.is_favourite = data["is_favourite"]
    if "exploited" in data:
        row.exploited = data["exploited"]
    if "bookmarked" in data:
        row.bookmarked = data["bookmarked"]
    db.commit()
    db.refresh(row)
    return _row_out(db, row)
