from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.auth import get_current_admin, get_current_user
from app.db.base import get_db
from app.models.order import OrderStatus
from app.models.user import User
from app.orders import services
from app.orders.schemas import OrderCreate, OrderResponse, OrderUpdateStatus, OrderUpdate

router = APIRouter(tags=["orders"])


@router.post("/api/orders", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
@router.post("/orders", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
def create_order(
    payload: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return services.create_order(db, payload, user=current_user)


@router.get("/api/orders", response_model=list[OrderResponse])
@router.get("/orders", response_model=list[OrderResponse])
def read_my_orders(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.models.user import UserRole
    if current_user.role == UserRole.ADMIN:
        return services.list_admin_orders(db, page=page, size=size)
    return services.list_user_orders(db, user=current_user, page=page, size=size)


@router.get("/api/orders/{order_id}", response_model=OrderResponse)
@router.get("/orders/{order_id}", response_model=OrderResponse)
def read_my_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.models.user import UserRole
    if current_user.role == UserRole.ADMIN:
        return services.get_order(db, order_id)
    return services.get_user_order(db, order_id, user=current_user)


@router.put("/orders/{order_id}", response_model=OrderResponse)
def update_order_legacy(
    order_id: int,
    payload: OrderUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    order = services.get_order(db, order_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(order, key, value)
    db.commit()
    db.refresh(order)
    return order


@router.delete("/orders/{order_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_order_legacy(
    order_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    services.cancel_order(db, order_id, admin=admin)


@router.get("/api/admin/orders", response_model=list[OrderResponse])
def read_admin_orders(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    status_filter: OrderStatus | None = Query(default=None, alias="status"),
    user_id: int | None = None,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    return services.list_admin_orders(db, page=page, size=size, status_filter=status_filter, user_id=user_id)


@router.get("/api/admin/orders/count", response_model=int)
def read_admin_orders_count(
    status_filter: OrderStatus | None = Query(default=None, alias="status"),
    user_id: int | None = None,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    return services.count_admin_orders(db, status_filter=status_filter, user_id=user_id)


@router.get("/api/admin/orders/{order_id}", response_model=OrderResponse)
def read_admin_order(
    order_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    return services.get_order(db, order_id)


@router.put("/api/admin/orders/{order_id}/status", response_model=OrderResponse)
def update_admin_order_status(
    order_id: int,
    payload: OrderUpdateStatus,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    return services.update_order_status(db, order_id, payload.status, admin=admin)


@router.delete("/api/admin/orders/{order_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_admin_order(
    order_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    services.cancel_order(db, order_id, admin=admin)
