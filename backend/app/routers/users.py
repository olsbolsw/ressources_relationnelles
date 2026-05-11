from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import get_password_hash
from app.database import get_db
from app.deps import get_current_user
from app.models import User, UserRole
from app.schemas import StaffCreate, UserAdminUpdate, UserOut

router = APIRouter()


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.patch("/{user_id}/status", response_model=UserOut)
def set_user_active(
    user_id: int,
    payload: UserAdminUpdate,
    db: Session = Depends(get_db),
    actor: User = Depends(get_current_user),
):
    if actor.role not in (UserRole.admin, UserRole.super_admin):
        raise HTTPException(status_code=403, detail="Administrators only")
    u = db.get(User, user_id)
    if not u:
        raise HTTPException(status_code=404, detail="Not found")
    if u.role == UserRole.super_admin and actor.role != UserRole.super_admin:
        raise HTTPException(status_code=403, detail="Cannot modify super admin")
    if payload.is_active is not None:
        u.is_active = payload.is_active
    db.commit()
    db.refresh(u)
    return u


@router.post("/staff", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_staff(
    payload: StaffCreate,
    db: Session = Depends(get_db),
    actor: User = Depends(get_current_user),
):
    if actor.role != UserRole.super_admin:
        raise HTTPException(status_code=403, detail="Super administrators only")
    if payload.role == UserRole.super_admin:
        raise HTTPException(status_code=400, detail="Cannot create another super admin via API")
    if db.execute(select(User).where(User.email == payload.email)).scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")
    u = User(
        email=payload.email,
        full_name=payload.full_name,
        hashed_password=get_password_hash(payload.password),
        role=payload.role,
        is_verified=True,
    )
    db.add(u)
    db.commit()
    db.refresh(u)
    return u
