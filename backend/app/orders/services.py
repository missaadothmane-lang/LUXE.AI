import logging

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, selectinload

from app.api.settings import get_shipping_fee
from app.models.order import Order, OrderItem, OrderStatus
from app.models.product import Product
from app.models.user import User
from app.orders.schemas import OrderCreate

logger = logging.getLogger(__name__)

ALLOWED_TRANSITIONS = {
    OrderStatus.PENDING: {OrderStatus.PAID, OrderStatus.CANCELLED},
    OrderStatus.PAID: {OrderStatus.SHIPPED, OrderStatus.CANCELLED},
    OrderStatus.SHIPPED: {OrderStatus.DELIVERED, OrderStatus.CANCELLED},
    OrderStatus.DELIVERED: set(),
    OrderStatus.CANCELLED: set(),
}


def create_order(db: Session, payload: OrderCreate, *, user: User) -> Order:
    from app.services.notification_service import create_notification

    order_items: list[OrderItem] = []
    total_price = 0.0

    if payload.items:
        product_ids = {item.product_id for item in payload.items}
        products = db.query(Product).filter(Product.id.in_(product_ids)).all()
        products_by_id = {product.id: product for product in products}
        missing_ids = product_ids - products_by_id.keys()
        if missing_ids:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

        for item in payload.items:
            product = products_by_id[item.product_id]
            # Decrement stock
            product.stock = max(0, product.stock - item.quantity)
            if product.stock < 5:
                try:
                    create_notification(
                        db,
                        title="Stock faible",
                        message=f"Le stock de '{product.name}' est descendu à {product.stock} unités.",
                        notification_type="STOCK"
                    )
                except Exception:
                    pass
            line_total = item.quantity * product.price
            total_price += line_total
            order_items.append(OrderItem(product_id=product.id, quantity=item.quantity, price=product.price))
    else:
        from app.models.order import CartItem as ModelCartItem
        items = db.query(ModelCartItem).filter(ModelCartItem.user_id == user.id).all()
        if not items:
            raise HTTPException(status_code=400, detail="Cart is empty")

        for item in items:
            if not item.product:
                continue
            # Decrement stock
            item.product.stock = max(0, item.product.stock - item.quantity)
            if item.product.stock < 5:
                try:
                    create_notification(
                        db,
                        title="Stock faible",
                        message=f"Le stock de '{item.product.name}' est descendu à {item.product.stock} unités.",
                        notification_type="STOCK"
                    )
                except Exception:
                    pass
            line_total = item.quantity * item.product.price
            total_price += line_total
            order_items.append(OrderItem(product_id=item.product_id, quantity=item.quantity, price=item.product.price))
            db.delete(item)

    shipping_fee = get_shipping_fee(db)
    final_total = total_price + shipping_fee
    
    customer_name = payload.full_name or user.name or "Guest"
    email = payload.email or user.email or ""
    address = payload.address or getattr(user, "address", None) or ""
    city = payload.city or getattr(user, "city", None) or ""

    order = Order(
        user_id=user.id,
        customer_name=customer_name,
        email=email,
        address=address,
        city=city,
        total_price=final_total,
        total=final_total,
        shipping_fee=shipping_fee,
        status=OrderStatus.PENDING,
        items=order_items,
    )
    db.add(order)

    if payload.full_name:
        user.name = payload.full_name
    if payload.email:
        user.email = payload.email
    if payload.address:
        user.address = payload.address
    if payload.city:
        user.city = payload.city

    db.commit()
    
    try:
        create_notification(
            db,
            title="Nouvelle commande",
            message=f"Commande #{order.id} d'un montant de ${order.total_price:.2f} par {order.customer_name}.",
            notification_type="ORDER"
        )
    except Exception:
        pass
        
    return get_order(db, order.id)


def list_admin_orders(
    db: Session,
    *,
    page: int,
    size: int,
    status_filter: OrderStatus | None = None,
    user_id: int | None = None,
) -> list[Order]:
    query = db.query(Order).options(
        selectinload(Order.items).selectinload(OrderItem.product),
        selectinload(Order.user)
    )
    if status_filter:
        query = query.filter(Order.status == status_filter)
    if user_id:
        query = query.filter(Order.user_id == user_id)
    return query.order_by(Order.id.desc()).offset((page - 1) * size).limit(size).all()


def count_admin_orders(
    db: Session,
    *,
    status_filter: OrderStatus | None = None,
    user_id: int | None = None,
) -> int:
    query = db.query(Order)
    if status_filter:
        query = query.filter(Order.status == status_filter)
    if user_id:
        query = query.filter(Order.user_id == user_id)
    return query.count()


def list_user_orders(db: Session, *, user: User, page: int, size: int) -> list[Order]:
    return (
        db.query(Order)
        .options(selectinload(Order.items))
        .filter(Order.user_id == user.id)
        .order_by(Order.id.desc())
        .offset((page - 1) * size)
        .limit(size)
        .all()
    )


def get_order(db: Session, order_id: int) -> Order:
    order = (
        db.query(Order)
        .options(
            selectinload(Order.items).selectinload(OrderItem.product),
            selectinload(Order.user)
        )
        .filter(Order.id == order_id)
        .first()
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    return order


def get_user_order(db: Session, order_id: int, *, user: User) -> Order:
    order = get_order(db, order_id)
    if order.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to access this order")
    return order


def update_order_status(db: Session, order_id: int, new_status: OrderStatus, *, admin: User) -> Order:
    order = get_order(db, order_id)
    _validate_status_transition(order.status, new_status)
    order.status = new_status
    db.commit()
    db.refresh(order)
    logger.info("admin_order_status_updated", extra={"admin_id": admin.id, "order_id": order.id, "status": new_status.value})
    return get_order(db, order.id)


def cancel_order(db: Session, order_id: int, *, admin: User) -> None:
    order = get_order(db, order_id)
    _validate_status_transition(order.status, OrderStatus.CANCELLED)
    order.status = OrderStatus.CANCELLED
    db.commit()
    logger.info("admin_order_cancelled", extra={"admin_id": admin.id, "order_id": order.id})


def _validate_status_transition(current_status: OrderStatus, new_status: OrderStatus) -> None:
    if current_status == OrderStatus.DELIVERED:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Delivered orders cannot be modified")
    if current_status == new_status:
        return
    if new_status not in ALLOWED_TRANSITIONS[current_status]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid status transition")
