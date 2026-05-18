import enum
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class UserRole(str, enum.Enum):
    citizen = "citizen"
    moderator = "moderator"
    admin = "admin"
    super_admin = "super_admin"


class ResourceVisibility(str, enum.Enum):
    private = "private"
    shared = "shared"
    public = "public"


class ResourceStatus(str, enum.Enum):
    draft = "draft"
    pending = "pending"
    published = "published"
    suspended = "suspended"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255))
    full_name: Mapped[str] = mapped_column(String(255), default="")
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.citizen)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    resources: Mapped[list["Resource"]] = relationship(back_populates="author")
    comments: Mapped[list["Comment"]] = relationship(back_populates="author")
    progress: Mapped[list["UserResourceProgress"]] = relationship(back_populates="user")
    participations: Mapped[list["ResourceParticipant"]] = relationship(
        back_populates="user", foreign_keys="ResourceParticipant.user_id"
    )
    resource_messages: Mapped[list["ResourceMessage"]] = relationship(back_populates="author")


class Category(Base):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120), unique=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    description: Mapped[str] = mapped_column(String(500), default="")

    resources: Mapped[list["Resource"]] = relationship(back_populates="category")


class Resource(Base):
    __tablename__ = "resources"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(255))
    slug: Mapped[str] = mapped_column(String(280), unique=True, index=True)
    summary: Mapped[str] = mapped_column(String(500), default="")
    body: Mapped[str] = mapped_column(Text, default="")
    relation_types: Mapped[str] = mapped_column(String(500), default="[]")
    resource_type: Mapped[str] = mapped_column(String(80), default="article")
    visibility: Mapped[ResourceVisibility] = mapped_column(
        Enum(ResourceVisibility), default=ResourceVisibility.public
    )
    status: Mapped[ResourceStatus] = mapped_column(
        Enum(ResourceStatus), default=ResourceStatus.published
    )
    category_id: Mapped[int | None] = mapped_column(ForeignKey("categories.id"), nullable=True)
    author_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    category: Mapped["Category | None"] = relationship(back_populates="resources")
    author: Mapped["User | None"] = relationship(back_populates="resources")
    comments: Mapped[list["Comment"]] = relationship(back_populates="resource", cascade="all, delete-orphan")
    progress_rows: Mapped[list["UserResourceProgress"]] = relationship(
        back_populates="resource", cascade="all, delete-orphan"
    )
    events: Mapped[list["ResourceEvent"]] = relationship(back_populates="resource", cascade="all, delete-orphan")
    participants: Mapped[list["ResourceParticipant"]] = relationship(
        back_populates="resource", cascade="all, delete-orphan"
    )
    messages: Mapped[list["ResourceMessage"]] = relationship(
        back_populates="resource", cascade="all, delete-orphan"
    )


class Comment(Base):
    __tablename__ = "comments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    resource_id: Mapped[int] = mapped_column(ForeignKey("resources.id"))
    author_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    parent_id: Mapped[int | None] = mapped_column(ForeignKey("comments.id"), nullable=True)
    body: Mapped[str] = mapped_column(Text)
    is_hidden: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    resource: Mapped["Resource"] = relationship(back_populates="comments")
    author: Mapped["User"] = relationship(back_populates="comments")


class UserResourceProgress(Base):
    __tablename__ = "user_resource_progress"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    resource_id: Mapped[int] = mapped_column(ForeignKey("resources.id"))
    is_favourite: Mapped[bool] = mapped_column(Boolean, default=False)
    exploited: Mapped[bool | None] = mapped_column(nullable=True, default=None)
    bookmarked: Mapped[bool] = mapped_column(Boolean, default=False)

    user: Mapped["User"] = relationship(back_populates="progress")
    resource: Mapped["Resource"] = relationship(back_populates="progress_rows")


class ResourceEvent(Base):
    __tablename__ = "resource_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    resource_id: Mapped[int | None] = mapped_column(ForeignKey("resources.id"), nullable=True)
    event_type: Mapped[str] = mapped_column(String(40))
    meta: Mapped[str] = mapped_column(String(500), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    resource: Mapped["Resource"] = relationship(back_populates="events")


class ResourceParticipant(Base):
    __tablename__ = "resource_participants"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    resource_id: Mapped[int] = mapped_column(ForeignKey("resources.id"), index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    invited_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    resource: Mapped["Resource"] = relationship(back_populates="participants")
    user: Mapped["User"] = relationship(back_populates="participations", foreign_keys=[user_id])
    inviter: Mapped["User | None"] = relationship(foreign_keys=[invited_by_id])


class ResourceMessage(Base):
    __tablename__ = "resource_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    resource_id: Mapped[int] = mapped_column(ForeignKey("resources.id"), index=True)
    author_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    body: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    resource: Mapped["Resource"] = relationship(back_populates="messages")
    author: Mapped["User"] = relationship(back_populates="resource_messages")
