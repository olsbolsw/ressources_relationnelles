from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field

from app.models import ResourceStatus, ResourceVisibility, UserRole


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenPayload(BaseModel):
    sub: Optional[str] = None


class UserBase(BaseModel):
    email: EmailStr
    full_name: str = ""


class UserCreate(UserBase):
    password: str = Field(min_length=6)


class UserOut(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    role: UserRole
    is_active: bool
    is_verified: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class UserAdminUpdate(BaseModel):
    is_active: Optional[bool] = None


class StaffCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    full_name: str = ""
    role: UserRole


class CategoryBase(BaseModel):
    name: str
    slug: str
    description: str = ""


class CategoryCreate(CategoryBase):
    pass


class CategoryOut(CategoryBase):
    id: int

    model_config = {"from_attributes": True}


class ResourceBase(BaseModel):
    title: str
    summary: str = ""
    body: str = ""
    relation_types: str = "[]"
    resource_type: str = "article"
    visibility: ResourceVisibility = ResourceVisibility.public
    category_id: Optional[int] = None


class ResourceCreate(ResourceBase):
    status: Optional[ResourceStatus] = None


class ResourceUpdate(BaseModel):
    title: Optional[str] = None
    summary: Optional[str] = None
    body: Optional[str] = None
    relation_types: Optional[str] = None
    resource_type: Optional[str] = None
    visibility: Optional[ResourceVisibility] = None
    category_id: Optional[int] = None
    status: Optional[ResourceStatus] = None


class ResourceOut(BaseModel):
    id: int
    title: str
    slug: str
    summary: str
    body: str
    relation_types: str
    resource_type: str
    visibility: ResourceVisibility
    status: ResourceStatus
    category_id: Optional[int]
    author_id: Optional[int]
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class CommentCreate(BaseModel):
    body: str = Field(min_length=1, max_length=4000)
    parent_id: Optional[int] = None


class CommentOut(BaseModel):
    id: int
    resource_id: int
    author_id: int
    parent_id: Optional[int]
    body: str
    is_hidden: bool
    created_at: datetime
    author_name: str = ""

    model_config = {"from_attributes": True}


class ProgressUpdate(BaseModel):
    is_favourite: Optional[bool] = None
    exploited: Optional[bool] = None
    bookmarked: Optional[bool] = None


class ProgressOut(BaseModel):
    resource_id: int
    is_favourite: bool
    exploited: Optional[bool] = None
    bookmarked: bool


class ProgressRowOut(BaseModel):
    resource_id: int
    title: str
    slug: str
    resource_type: str = "article"
    is_favourite: bool
    exploited: Optional[bool] = None
    bookmarked: bool


class ParticipationOut(BaseModel):
    resource_id: int
    title: str
    slug: str
    resource_type: str
    author_name: str
    invited_at: datetime


class ProgressDashboardOut(BaseModel):
    favourites: list[ProgressRowOut] = []
    exploited: list[ProgressRowOut] = []
    not_exploited: list[ProgressRowOut] = []
    bookmarked: list[ProgressRowOut] = []
    participations: list[ParticipationOut] = []


class ShareOut(BaseModel):
    share_url: str
    slug: str
    visibility: ResourceVisibility
    message: str = ""


class InviteParticipantRequest(BaseModel):
    email: EmailStr


class ParticipantOut(BaseModel):
    id: int
    user_id: int
    full_name: str
    email: EmailStr
    invited_by_id: Optional[int]
    created_at: datetime
    is_owner: bool = False


class ResourceMessageCreate(BaseModel):
    body: str = Field(min_length=1, max_length=4000)


class ResourceMessageOut(BaseModel):
    id: int
    resource_id: int
    author_id: int
    author_name: str
    body: str
    created_at: datetime


class StatsSummary(BaseModel):
    total_resources: int
    published_public: int
    total_users: int
    views: int
    searches: int
    shares: int
    creations: int
