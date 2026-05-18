from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Resource, ResourceParticipant, User

ACTIVITY_TYPES = frozenset({"activite", "jeu", "activity"})


def is_collaborative_resource(resource: Resource) -> bool:
    return resource.resource_type.lower() in ACTIVITY_TYPES


def is_participant(db: Session, resource_id: int, user_id: int) -> bool:
    row = db.execute(
        select(ResourceParticipant.id).where(
            ResourceParticipant.resource_id == resource_id,
            ResourceParticipant.user_id == user_id,
        )
    ).scalar_one_or_none()
    return row is not None


def ensure_author_participant(db: Session, resource: Resource) -> None:
    if not is_collaborative_resource(resource):
        return
    if is_participant(db, resource.id, resource.author_id or 0):
        return
    if not resource.author_id:
        return
    db.add(
        ResourceParticipant(
            resource_id=resource.id,
            user_id=resource.author_id,
            invited_by_id=None,
        )
    )
    db.commit()


def can_manage_participants(db: Session, resource: Resource, user: User) -> bool:
    if resource.author_id == user.id:
        return True
    return is_participant(db, resource.id, user.id)


def list_participant_users(db: Session, resource_id: int) -> list[tuple[ResourceParticipant, User]]:
    rows = list(
        db.execute(
            select(ResourceParticipant, User)
            .join(User, ResourceParticipant.user_id == User.id)
            .where(ResourceParticipant.resource_id == resource_id)
            .order_by(ResourceParticipant.created_at.asc())
        ).all()
    )
    return [(p, u) for p, u in rows]
