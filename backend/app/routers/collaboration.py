from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Resource, ResourceMessage, ResourceParticipant, User
from app.schemas import (
    InviteParticipantRequest,
    ParticipantOut,
    ParticipationOut,
    ResourceMessageCreate,
    ResourceMessageOut,
)
from app.services.users import find_user_by_email
from app.services.participants import (
    can_manage_participants,
    ensure_author_participant,
    is_collaborative_resource,
    is_participant,
    list_participant_users,
)

router = APIRouter()


@router.get("/participations/mine", response_model=list[ParticipationOut])
def my_participations(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Activités auxquelles l'utilisateur a été invité (hors ressources dont il est l'auteur)."""
    rows = list(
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
    return [
        ParticipationOut(
            resource_id=r.id,
            title=r.title,
            slug=r.slug,
            resource_type=r.resource_type,
            author_name=author.full_name or author.email,
            invited_at=p.created_at,
        )
        for p, r, author in rows
    ]


def _require_collaborative(r: Resource) -> None:
    if not is_collaborative_resource(r):
        raise HTTPException(
            status_code=400,
            detail="Les invitations et messages sont réservés aux ressources de type activité ou jeu.",
        )


def _require_participant(db: Session, r: Resource, user: User) -> None:
    if r.author_id == user.id:
        return
    if not is_participant(db, r.id, user.id):
        raise HTTPException(status_code=403, detail="Accès réservé aux participants")


@router.get("/resources/{resource_id}/participants", response_model=list[ParticipantOut])
def list_participants(
    resource_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    r = db.get(Resource, resource_id)
    if not r:
        raise HTTPException(status_code=404, detail="Not found")
    _require_collaborative(r)
    _require_participant(db, r, user)
    return [
        ParticipantOut(
            id=p.id,
            user_id=u.id,
            full_name=u.full_name,
            email=u.email,
            invited_by_id=p.invited_by_id,
            created_at=p.created_at,
            is_owner=r.author_id == u.id,
        )
        for p, u in list_participant_users(db, resource_id)
    ]


@router.post(
    "/resources/{resource_id}/participants/invite",
    response_model=ParticipantOut,
    status_code=status.HTTP_201_CREATED,
)
def invite_participant(
    resource_id: int,
    payload: InviteParticipantRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    r = db.get(Resource, resource_id)
    if not r:
        raise HTTPException(status_code=404, detail="Not found")
    _require_collaborative(r)
    if r.author_id != user.id:
        raise HTTPException(status_code=403, detail="Seul l'auteur peut inviter des participants")
    ensure_author_participant(db, r)
    invitee = find_user_by_email(db, payload.email)
    if not invitee:
        raise HTTPException(
            status_code=404,
            detail="Aucun compte inscrit avec cet email. La personne doit d'abord créer un compte.",
        )
    if not invitee.is_active:
        raise HTTPException(status_code=400, detail="Compte inactif")
    if invitee.id == user.id:
        raise HTTPException(status_code=400, detail="Vous êtes déjà participant")
    existing = db.execute(
        select(ResourceParticipant).where(
            ResourceParticipant.resource_id == resource_id,
            ResourceParticipant.user_id == invitee.id,
        )
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=400, detail="Déjà participant")
    p = ResourceParticipant(
        resource_id=resource_id,
        user_id=invitee.id,
        invited_by_id=user.id,
    )
    db.add(p)
    db.commit()
    db.refresh(p)
    return ParticipantOut(
        id=p.id,
        user_id=invitee.id,
        full_name=invitee.full_name,
        email=invitee.email,
        invited_by_id=p.invited_by_id,
        created_at=p.created_at,
        is_owner=False,
    )


@router.get("/resources/{resource_id}/messages", response_model=list[ResourceMessageOut])
def list_messages(
    resource_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    r = db.get(Resource, resource_id)
    if not r:
        raise HTTPException(status_code=404, detail="Not found")
    _require_collaborative(r)
    _require_participant(db, r, user)
    rows = list(
        db.execute(
            select(ResourceMessage, User)
            .join(User, ResourceMessage.author_id == User.id)
            .where(ResourceMessage.resource_id == resource_id)
            .order_by(ResourceMessage.created_at.asc())
        ).all()
    )
    return [
        ResourceMessageOut(
            id=m.id,
            resource_id=m.resource_id,
            author_id=m.author_id,
            author_name=u.full_name or u.email,
            body=m.body,
            created_at=m.created_at,
        )
        for m, u in rows
    ]


@router.post(
    "/resources/{resource_id}/messages",
    response_model=ResourceMessageOut,
    status_code=status.HTTP_201_CREATED,
)
def post_message(
    resource_id: int,
    payload: ResourceMessageCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    r = db.get(Resource, resource_id)
    if not r:
        raise HTTPException(status_code=404, detail="Not found")
    _require_collaborative(r)
    _require_participant(db, r, user)
    msg = ResourceMessage(resource_id=resource_id, author_id=user.id, body=payload.body.strip())
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return ResourceMessageOut(
        id=msg.id,
        resource_id=msg.resource_id,
        author_id=msg.author_id,
        author_name=user.full_name or user.email,
        body=msg.body,
        created_at=msg.created_at,
    )
