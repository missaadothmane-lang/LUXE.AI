import logging

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.admin.users.schemas import UserCreate, UserUpdate
from app.models.user import User, UserStatus
from app.services.auth_service import hash_password

logger = logging.getLogger(__name__)


def list_users(
    db: Session,
    *,
    page: int,
    size: int,
    role: str | None = None,
    status_filter: str | None = None,
) -> list[User]:
    query = db.query(User)
    if role:
        query = query.filter(User.role == role)
    if status_filter:
        query = query.filter(User.status == status_filter)
    return query.order_by(User.id.asc()).offset((page - 1) * size).limit(size).all()


def get_user(db: Session, user_id: int) -> User:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user


def create_user(db: Session, payload: UserCreate, *, admin: User) -> User:
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

    user = User(
        name=payload.name,
        email=payload.email,
        password=hash_password(payload.password),
        role=payload.role,
        status=UserStatus.ACTIVE,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    logger.info("admin_user_created", extra={"admin_id": admin.id, "target_user_id": user.id})
    return user


def update_user(db: Session, user_id: int, payload: UserUpdate, *, admin: User) -> User:
    user = get_user(db, user_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(user, key, value)
    db.commit()
    db.refresh(user)
    logger.info("admin_user_updated", extra={"admin_id": admin.id, "target_user_id": user.id})
    return user


def soft_delete_user(db: Session, user_id: int, *, admin: User) -> None:
    user = get_user(db, user_id)
    user.status = UserStatus.DISABLED
    db.commit()
    logger.info("admin_user_disabled", extra={"admin_id": admin.id, "target_user_id": user.id})
