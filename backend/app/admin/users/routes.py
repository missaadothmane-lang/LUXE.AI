from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.admin.users import service
from app.admin.users.schemas import UserCreate, UserResponse, UserUpdate
from app.api.auth import get_current_admin
from app.db.base import get_db
from app.models.user import User, UserRole, UserStatus

router = APIRouter(tags=["admin-users"])


@router.post("/api/admin/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
@router.post("/auth/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: UserCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    return service.create_user(db, payload, admin=admin)


@router.get("/api/admin/users", response_model=list[UserResponse])
@router.get("/auth/users", response_model=list[UserResponse])
def read_users(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    role: UserRole | None = None,
    status_filter: UserStatus | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    return service.list_users(db, page=page, size=size, role=role, status_filter=status_filter)


@router.get("/api/admin/users/{user_id}", response_model=UserResponse)
@router.get("/auth/users/{user_id}", response_model=UserResponse)
def read_user(
    user_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    return service.get_user(db, user_id)


@router.put("/api/admin/users/{user_id}", response_model=UserResponse)
@router.put("/auth/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    payload: UserUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    return service.update_user(db, user_id, payload, admin=admin)


@router.delete("/api/admin/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
@router.delete("/auth/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    service.soft_delete_user(db, user_id, admin=admin)
