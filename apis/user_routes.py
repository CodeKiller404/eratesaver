import logging
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from database.db import get_db
from models.user import EmailCheckRequest, User, UserCreateRequest, UserResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["users"])


@router.post("/check-email")
async def check_email(request: EmailCheckRequest, db: AsyncSession = Depends(get_db)):
    """Check if a user exists by email. Updates last_visit if found."""
    logger.info("Email check requested for: %s", request.email)

    result = await db.execute(select(User).where(User.email == request.email))
    user = result.scalar_one_or_none()

    if user:
        logger.info("User found: %s", request.email)
        user.last_visit = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(user)
        return {"exists": True, "user": UserResponse.model_validate(user).model_dump()}

    logger.info("User not found: %s", request.email)
    return {"exists": False}


@router.post("/register", status_code=201)
async def register_user(request: UserCreateRequest, db: AsyncSession = Depends(get_db)):
    """Register a new user."""
    logger.info("Registration requested for: %s", request.email)

    new_user = User(
        email=request.email,
        first_name=request.first_name,
        last_name=request.last_name,
        phone=request.phone,
        zip_code=request.zip_code,
        credit_score=request.credit_score,
        loan_amount=request.loan_amount,
    )

    try:
        db.add(new_user)
        await db.commit()
        await db.refresh(new_user)
        logger.info("User registered successfully: %s", request.email)
        return {
            "exists": True,
            "user": UserResponse.model_validate(new_user).model_dump(),
        }
    except IntegrityError:
        await db.rollback()
        logger.warning("Duplicate registration attempt: %s", request.email)
        raise HTTPException(status_code=409, detail="Email already registered")
