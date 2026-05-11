from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Category, User, UserRole
from app.schemas import CategoryCreate, CategoryOut

router = APIRouter()


@router.get("", response_model=list[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    return list(db.execute(select(Category).order_by(Category.name)).scalars().all())


@router.post("", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: CategoryCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if user.role not in (UserRole.admin, UserRole.super_admin):
        raise HTTPException(status_code=403, detail="Administrators only")
    if db.execute(select(Category).where(Category.slug == payload.slug)).scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Slug already exists")
    c = Category(name=payload.name, slug=payload.slug, description=payload.description)
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


@router.patch("/{category_id}", response_model=CategoryOut)
def update_category(
    category_id: int,
    payload: CategoryCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if user.role not in (UserRole.admin, UserRole.super_admin):
        raise HTTPException(status_code=403, detail="Administrators only")
    c = db.get(Category, category_id)
    if not c:
        raise HTTPException(status_code=404, detail="Not found")
    c.name = payload.name
    c.slug = payload.slug
    c.description = payload.description
    db.commit()
    db.refresh(c)
    return c


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(category_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.role not in (UserRole.admin, UserRole.super_admin):
        raise HTTPException(status_code=403, detail="Administrators only")
    c = db.get(Category, category_id)
    if not c:
        raise HTTPException(status_code=404, detail="Not found")
    db.delete(c)
    db.commit()
