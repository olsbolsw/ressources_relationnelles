from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import User


def normalize_email(email: str) -> str:
    return email.strip().lower()


def find_user_by_email(db: Session, email: str) -> User | None:
    """Retourne le compte le plus ancien si des doublons existent (emails en double à la casse près)."""
    normalized = normalize_email(email)
    return db.execute(
        select(User).where(func.lower(User.email) == normalized).order_by(User.id.asc()).limit(1)
    ).scalar_one_or_none()


def dedupe_users_by_email(db: Session) -> int:
    """Garde le compte le plus ancien par email (insensible à la casse) et réattribue les données liées."""
    from app.models import Comment, Resource, ResourceMessage, ResourceParticipant, UserResourceProgress

    users = list(db.execute(select(User).order_by(User.id.asc())).scalars().all())
    seen: dict[str, User] = {}
    removed = 0
    for user in users:
        key = normalize_email(user.email)
        if key in seen:
            keeper = seen[key]
            for res in list(user.resources):
                res.author_id = keeper.id
            db.execute(
                Comment.__table__.update()
                .where(Comment.author_id == user.id)
                .values(author_id=keeper.id)
            )
            db.execute(
                UserResourceProgress.__table__.update()
                .where(UserResourceProgress.user_id == user.id)
                .values(user_id=keeper.id)
            )
            db.execute(
                ResourceParticipant.__table__.update()
                .where(ResourceParticipant.user_id == user.id)
                .values(user_id=keeper.id)
            )
            db.execute(
                ResourceParticipant.__table__.update()
                .where(ResourceParticipant.invited_by_id == user.id)
                .values(invited_by_id=keeper.id)
            )
            db.execute(
                ResourceMessage.__table__.update()
                .where(ResourceMessage.author_id == user.id)
                .values(author_id=keeper.id)
            )
            db.delete(user)
            removed += 1
        else:
            if user.email != key:
                user.email = key
            seen[key] = user
    if removed:
        db.commit()
    return removed
