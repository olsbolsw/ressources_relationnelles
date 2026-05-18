from typing import Annotated, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Resource, ResourceEvent, ResourceStatus, ResourceVisibility, User, UserRole
from app.schemas import ResourceCreate, ResourceOut, ResourceUpdate, ShareOut
from app.services.participants import ensure_author_participant, is_participant
from app.util_slug import slugify, unique_resource_slug

router = APIRouter()
optional_bearer = HTTPBearer(auto_error=False)


def _log_event(db: Session, resource_id: int, event_type: str, meta: str = ""):
    db.add(ResourceEvent(resource_id=resource_id, event_type=event_type, meta=meta))
    db.commit()


def _search_clause(q: str):
    like = f"%{q.strip().lower()}%"
    return or_(
        func.lower(Resource.title).like(like),
        func.lower(Resource.summary).like(like),
    )


def _can_read_with_db(db: Session, user: Optional[User], r: Resource) -> bool:
    if r.status == ResourceStatus.published and r.visibility == ResourceVisibility.public:
        return True
    if not user:
        return False
    if user.role in (UserRole.moderator, UserRole.admin, UserRole.super_admin):
        return True
    if r.author_id == user.id:
        return True
    if r.status == ResourceStatus.published and r.visibility == ResourceVisibility.shared:
        return True
    if is_participant(db, r.id, user.id):
        return True
    return False


def get_optional_user(
    cred: Annotated[Optional[HTTPAuthorizationCredentials], Depends(optional_bearer)],
    db: Session = Depends(get_db),
) -> Optional[User]:
    if not cred or cred.credentials is None:
        return None
    from app.core.security import decode_token

    uid = decode_token(cred.credentials)
    if not uid or not uid.isdigit():
        return None
    return db.get(User, int(uid))


@router.get("", response_model=list[ResourceOut])
def list_resources(
    db: Session = Depends(get_db),
    q: Optional[str] = None,
    category_id: Optional[int] = None,
):
    """Catalogue public (sans compte)."""
    stmt = select(Resource).where(
        Resource.status == ResourceStatus.published,
        Resource.visibility == ResourceVisibility.public,
    )
    if category_id:
        stmt = stmt.where(Resource.category_id == category_id)
    if q:
        stmt = stmt.where(_search_clause(q))
    stmt = stmt.order_by(Resource.created_at.desc())
    return list(db.execute(stmt).scalars().all())


@router.get("/catalog", response_model=list[ResourceOut])
def list_catalog_extended(
    db: Session = Depends(get_db),
    q: Optional[str] = None,
    category_id: Optional[int] = None,
    current_user: User = Depends(get_current_user),
):
    """Publiées : publiques + partagées pour les comptes authentifiés."""
    stmt = select(Resource).where(Resource.status == ResourceStatus.published)
    conds = [Resource.visibility == ResourceVisibility.public]
    if current_user.role in (
        UserRole.citizen,
        UserRole.moderator,
        UserRole.admin,
        UserRole.super_admin,
    ):
        conds.append(Resource.visibility == ResourceVisibility.shared)
    stmt = stmt.where(or_(*conds))
    if category_id:
        stmt = stmt.where(Resource.category_id == category_id)
    if q:
        stmt = stmt.where(_search_clause(q))
    stmt = stmt.order_by(Resource.created_at.desc())
    return list(db.execute(stmt).scalars().all())


@router.get("/mine", response_model=list[ResourceOut])
def my_resources(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    stmt = select(Resource).where(Resource.author_id == user.id).order_by(Resource.updated_at.desc())
    return list(db.execute(stmt).scalars().all())


@router.get("/pending", response_model=list[ResourceOut])
def pending_moderation(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.role not in (UserRole.moderator, UserRole.admin, UserRole.super_admin):
        raise HTTPException(status_code=403, detail="Moderators only")
    stmt = (
        select(Resource)
        .where(Resource.status == ResourceStatus.pending)
        .order_by(Resource.created_at.asc())
    )
    return list(db.execute(stmt).scalars().all())


@router.get("/admin", response_model=list[ResourceOut])
def admin_list_resources(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    status_filter: Optional[ResourceStatus] = Query(None, alias="status"),
    q: Optional[str] = None,
):
    if user.role not in (UserRole.admin, UserRole.super_admin):
        raise HTTPException(status_code=403, detail="Administrators only")
    stmt = select(Resource)
    if status_filter:
        stmt = stmt.where(Resource.status == status_filter)
    if q:
        stmt = stmt.where(_search_clause(q))
    stmt = stmt.order_by(Resource.created_at.desc())
    return list(db.execute(stmt).scalars().all())


@router.get("/id/{resource_id}", response_model=ResourceOut)
def get_by_id(
    resource_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    r = db.get(Resource, resource_id)
    if not r:
        raise HTTPException(status_code=404, detail="Not found")
    if not _can_read_with_db(db, user, r):
        raise HTTPException(status_code=404, detail="Not found")
    return r


@router.get("/by-slug/{slug}", response_model=ResourceOut)
def get_by_slug(
    slug: str,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_optional_user),
):
    r = db.execute(select(Resource).where(Resource.slug == slug)).scalar_one_or_none()
    if not r:
        raise HTTPException(status_code=404, detail="Not found")
    if not _can_read_with_db(db, user, r):
        raise HTTPException(status_code=404, detail="Not found")
    if user and r.author_id == user.id:
        ensure_author_participant(db, r)
    if r.status == ResourceStatus.published and r.visibility == ResourceVisibility.public:
        _log_event(db, r.id, "view", "")
    return r


@router.post("", response_model=ResourceOut, status_code=status.HTTP_201_CREATED)
def create_resource(payload: ResourceCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    base = slugify(payload.title)
    slug = unique_resource_slug(db, base)
    if user.role == UserRole.citizen:
        if payload.visibility == ResourceVisibility.public:
            st = ResourceStatus.pending
        else:
            st = ResourceStatus.draft
    elif user.role in (UserRole.admin, UserRole.super_admin, UserRole.moderator):
        st = payload.status or ResourceStatus.published
    else:
        st = ResourceStatus.pending
    r = Resource(
        title=payload.title,
        slug=slug,
        summary=payload.summary,
        body=payload.body,
        relation_types=payload.relation_types,
        resource_type=payload.resource_type,
        visibility=payload.visibility,
        status=st,
        category_id=payload.category_id,
        author_id=user.id,
    )
    db.add(r)
    db.commit()
    db.refresh(r)
    ensure_author_participant(db, r)
    _log_event(db, r.id, "create", f"user:{user.id}")
    return r


@router.patch("/id/{resource_id}", response_model=ResourceOut)
def update_resource(
    resource_id: int,
    payload: ResourceUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    r = db.get(Resource, resource_id)
    if not r:
        raise HTTPException(status_code=404, detail="Not found")
    if user.role not in (UserRole.admin, UserRole.super_admin, UserRole.moderator) and r.author_id != user.id:
        raise HTTPException(status_code=403, detail="Forbidden")
    data = payload.model_dump(exclude_unset=True)
    if data.get("title"):
        r.title = data["title"]
        r.slug = unique_resource_slug(db, slugify(data["title"]))
    for k in ("summary", "body", "relation_types", "resource_type", "visibility", "category_id", "status"):
        if k in data:
            if k == "status" and user.role == UserRole.citizen:
                continue
            setattr(r, k, data[k])
    if (
        user.role == UserRole.citizen
        and data.get("visibility") == ResourceVisibility.public
        and r.status == ResourceStatus.draft
    ):
        r.status = ResourceStatus.pending
    db.commit()
    db.refresh(r)
    ensure_author_participant(db, r)
    return r


def _share_path(r: Resource) -> str:
    return f"/r/{r.slug}"


@router.post("/id/{resource_id}/share", response_model=ShareOut)
def share_resource(
    resource_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    r = db.get(Resource, resource_id)
    if not r:
        raise HTTPException(status_code=404, detail="Not found")
    if not _can_read_with_db(db, user, r):
        raise HTTPException(status_code=404, detail="Not found")

    is_author = r.author_id == user.id
    path = _share_path(r)

    # Citoyen (non auteur) : partager une publication publique = copier le lien + statistique
    if not is_author and user.role == UserRole.citizen:
        if r.status != ResourceStatus.published or r.visibility != ResourceVisibility.public:
            raise HTTPException(
                status_code=403,
                detail="Vous pouvez partager les ressources publiées et publiques du catalogue.",
            )
        _log_event(db, r.id, "share", f"user:{user.id}")
        return ShareOut(
            share_url=path,
            slug=r.slug,
            visibility=r.visibility,
            message="Lien de la publication prêt à être envoyé.",
        )

    if not is_author and user.role not in (UserRole.moderator, UserRole.admin, UserRole.super_admin):
        raise HTTPException(status_code=403, detail="Seul l'auteur peut modifier la visibilité")

    if r.status not in (ResourceStatus.published, ResourceStatus.pending, ResourceStatus.draft):
        raise HTTPException(status_code=400, detail="Ressource non partageable")

    message = "Lien de partage prêt."
    if r.visibility == ResourceVisibility.private:
        r.visibility = ResourceVisibility.shared
        if r.status == ResourceStatus.draft:
            r.status = ResourceStatus.pending
        db.commit()
        db.refresh(r)
        message = (
            "Ressource passée en mode partagé (visible par les comptes connectés). "
            "Lien copié dans le presse-papiers."
        )
    elif r.status == ResourceStatus.published and r.visibility == ResourceVisibility.public:
        message = "Publication publique : lien copié pour la diffuser."
    elif r.visibility == ResourceVisibility.shared:
        message = "Ressource partagée : lien copié."

    _log_event(db, r.id, "share", f"user:{user.id}")
    return ShareOut(
        share_url=path,
        slug=r.slug,
        visibility=r.visibility,
        message=message,
    )


@router.post("/id/{resource_id}/validate", response_model=ResourceOut)
def validate_resource(resource_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.role not in (UserRole.moderator, UserRole.admin, UserRole.super_admin):
        raise HTTPException(status_code=403, detail="Moderators only")
    r = db.get(Resource, resource_id)
    if not r:
        raise HTTPException(status_code=404, detail="Not found")
    r.status = ResourceStatus.published
    db.commit()
    db.refresh(r)
    return r


@router.post("/id/{resource_id}/suspend", response_model=ResourceOut)
def suspend_resource(resource_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.role not in (UserRole.admin, UserRole.super_admin, UserRole.moderator):
        raise HTTPException(status_code=403, detail="Forbidden")
    r = db.get(Resource, resource_id)
    if not r:
        raise HTTPException(status_code=404, detail="Not found")
    r.status = ResourceStatus.suspended
    db.commit()
    db.refresh(r)
    return r


@router.delete("/id/{resource_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resource(resource_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    r = db.get(Resource, resource_id)
    if not r:
        raise HTTPException(status_code=404, detail="Not found")
    if user.role in (UserRole.admin, UserRole.super_admin):
        db.delete(r)
        db.commit()
        return
    if r.author_id == user.id and r.status in (ResourceStatus.draft, ResourceStatus.pending):
        db.delete(r)
        db.commit()
        return
    raise HTTPException(
        status_code=403,
        detail="Seuls les brouillons et ressources en attente peuvent être supprimés par leur auteur.",
    )
