from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Comment, Resource, ResourceStatus, ResourceVisibility, User, UserRole
from app.schemas import CommentCreate, CommentOut

router = APIRouter()

# Re-import optional from resources pattern - duplicate Depends: copy get_optional_user here
from typing import Annotated

from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

optional_bearer = HTTPBearer(auto_error=False)


def get_optional_user_comments(
    cred: Annotated[Optional[HTTPAuthorizationCredentials], Depends(optional_bearer)],
    db: Session = Depends(get_db),
) -> Optional[User]:
    if not cred or not cred.credentials:
        return None
    from app.core.security import decode_token

    uid = decode_token(cred.credentials)
    if not uid or not uid.isdigit():
        return None
    return db.get(User, int(uid))


@router.get("/resource/{resource_id}", response_model=list[CommentOut])
def list_comments(
    resource_id: int,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_optional_user_comments),
):
    r = db.get(Resource, resource_id)
    if not r:
        raise HTTPException(status_code=404, detail="Resource not found")
    stmt = select(Comment).where(Comment.resource_id == resource_id, Comment.is_hidden.is_(False))
    rows = list(db.execute(stmt.order_by(Comment.created_at.asc())).scalars().all())
    out: list[CommentOut] = []
    for c in rows:
        author = db.get(User, c.author_id)
        out.append(
            CommentOut(
                id=c.id,
                resource_id=c.resource_id,
                author_id=c.author_id,
                parent_id=c.parent_id,
                body=c.body,
                is_hidden=c.is_hidden,
                created_at=c.created_at,
                author_name=author.full_name if author else "",
            )
        )
    return out


@router.post("/resource/{resource_id}", response_model=CommentOut, status_code=status.HTTP_201_CREATED)
def add_comment(
    resource_id: int,
    payload: CommentCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    r = db.get(Resource, resource_id)
    if not r:
        raise HTTPException(status_code=404, detail="Resource not found")
    if r.status != ResourceStatus.published or r.visibility == ResourceVisibility.private:
        if user.role not in (UserRole.moderator, UserRole.admin, UserRole.super_admin) and r.author_id != user.id:
            raise HTTPException(status_code=403, detail="Cannot comment on this resource")
    c = Comment(
        resource_id=resource_id,
        author_id=user.id,
        parent_id=payload.parent_id,
        body=payload.body,
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    return CommentOut(
        id=c.id,
        resource_id=c.resource_id,
        author_id=c.author_id,
        parent_id=c.parent_id,
        body=c.body,
        is_hidden=c.is_hidden,
        created_at=c.created_at,
        author_name=user.full_name,
    )


@router.post("/{comment_id}/hide", response_model=CommentOut)
def hide_comment(comment_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.role not in (UserRole.moderator, UserRole.admin, UserRole.super_admin):
        raise HTTPException(status_code=403, detail="Moderators only")
    c = db.get(Comment, comment_id)
    if not c:
        raise HTTPException(status_code=404, detail="Not found")
    c.is_hidden = True
    db.commit()
    db.refresh(c)
    author = db.get(User, c.author_id)
    return CommentOut(
        id=c.id,
        resource_id=c.resource_id,
        author_id=c.author_id,
        parent_id=c.parent_id,
        body=c.body,
        is_hidden=c.is_hidden,
        created_at=c.created_at,
        author_name=author.full_name if author else "",
    )
