from datetime import datetime, timezone

from pydantic import BaseModel, field_validator
from typing import Optional
import re

from sqlalchemy import String, DateTime
from sqlalchemy.orm import Mapped, mapped_column

from database.db import Base


# ── SQLAlchemy ORM Model ──


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String, unique=True, nullable=False, index=True)
    first_name: Mapped[str] = mapped_column(String, nullable=False)
    last_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    phone: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    zip_code: Mapped[str] = mapped_column(String, nullable=False)
    credit_score: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    loan_amount: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=lambda: datetime.now(timezone.utc)
    )
    last_visit: Mapped[datetime] = mapped_column(
        DateTime, default=lambda: datetime.now(timezone.utc)
    )


# ── Pydantic Schemas ──


class EmailCheckRequest(BaseModel):
    email: str

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        v = v.strip().lower()
        if not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", v):
            raise ValueError("Invalid email format")
        return v


class UserCreateRequest(BaseModel):
    email: str
    first_name: str
    last_name: Optional[str] = None
    phone: Optional[str] = None
    zip_code: str
    credit_score: Optional[str] = None
    loan_amount: Optional[str] = None

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        v = v.strip().lower()
        if not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", v):
            raise ValueError("Invalid email format")
        return v

    @field_validator("first_name")
    @classmethod
    def validate_first_name(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("First name is required")
        return v

    @field_validator("zip_code")
    @classmethod
    def validate_zip_code(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 5:
            raise ValueError("ZIP code must be at least 5 characters")
        return v


class UserResponse(BaseModel):
    id: int
    email: str
    first_name: str
    last_name: Optional[str] = None
    phone: Optional[str] = None
    zip_code: str
    credit_score: Optional[str] = None
    loan_amount: Optional[str] = None
    created_at: datetime
    last_visit: datetime

    model_config = {"from_attributes": True}
