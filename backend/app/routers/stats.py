from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Resource, ResourceEvent, ResourceStatus, ResourceVisibility, User, UserRole
from app.schemas import StatsSummary

router = APIRouter()


@router.get("/summary", response_model=StatsSummary)
def stats_summary(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.role not in (UserRole.admin, UserRole.super_admin):
        raise HTTPException(status_code=403, detail="Administrators only")
    total_resources = db.execute(select(func.count()).select_from(Resource)).scalar_one()
    published_public = db.execute(
        select(func.count())
        .select_from(Resource)
        .where(
            Resource.status == ResourceStatus.published,
            Resource.visibility == ResourceVisibility.public,
        )
    ).scalar_one()
    total_users = db.execute(select(func.count()).select_from(User)).scalar_one()
    views = db.execute(
        select(func.count()).select_from(ResourceEvent).where(ResourceEvent.event_type == "view")
    ).scalar_one()
    searches = db.execute(
        select(func.count()).select_from(ResourceEvent).where(ResourceEvent.event_type == "search")
    ).scalar_one()
    shares = db.execute(
        select(func.count()).select_from(ResourceEvent).where(ResourceEvent.event_type == "share")
    ).scalar_one()
    creations = db.execute(
        select(func.count()).select_from(ResourceEvent).where(ResourceEvent.event_type == "create")
    ).scalar_one()
    return StatsSummary(
        total_resources=total_resources,
        published_public=published_public,
        total_users=total_users,
        views=views,
        searches=searches,
        shares=shares,
        creations=creations,
    )


@router.post("/log-search")
def log_search(db: Session = Depends(get_db), q: str = Query("", max_length=200)):
    """Public endpoint to register a catalogue search (anonymised)."""
    db.add(ResourceEvent(resource_id=None, event_type="search", meta=q[:200]))
    db.commit()
    return {"ok": True}
