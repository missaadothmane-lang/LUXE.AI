from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import cast, String
from pydantic import BaseModel
from typing import List, Optional

from app.api.auth import get_admin_user
from app.db.base import get_db
from app.db.schemas import ProductOut
from app.models.product import Product
from app.models.user import User
from app.models.order import Order
from app.models.search_log import SearchLog

router = APIRouter(prefix="/search", tags=["search"])


class GlobalSearchProduct(BaseModel):
    id: int
    name: str
    price: float
    image: str
    category: str
    stock: int

    class Config:
        from_attributes = True


class GlobalSearchUser(BaseModel):
    id: int
    name: str
    email: str
    role: str

    class Config:
        from_attributes = True


class GlobalSearchOrder(BaseModel):
    id: int
    customer_name: Optional[str] = None
    email: Optional[str] = None
    total: Optional[float] = None
    status: str

    class Config:
        from_attributes = True


class GlobalSearchResponse(BaseModel):
    products: List[GlobalSearchProduct]
    users: List[GlobalSearchUser]
    orders: List[GlobalSearchOrder]


@router.get("", response_model=list[ProductOut])
def search(q: str, db: Session = Depends(get_db)):
    db.add(SearchLog(query=q))
    db.commit()
    return db.query(Product).filter(Product.name.ilike(f"%{q}%")).all()


@router.get("/global", response_model=GlobalSearchResponse)
def global_search(
    q: str,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    """
    Global search for products, users, and orders matching query 'q'.
    """
    if not q or len(q.strip()) < 2:
        return {"products": [], "users": [], "orders": []}

    query_str = f"%{q.strip()}%"

    # Search products
    products = (
        db.query(Product)
        .filter(Product.name.ilike(query_str) | Product.category.ilike(query_str))
        .limit(5)
        .all()
    )

    # Search users
    users = (
        db.query(User)
        .filter(User.name.ilike(query_str) | User.email.ilike(query_str))
        .limit(5)
        .all()
    )

    # Search orders
    order_filter = Order.customer_name.ilike(query_str) | Order.email.ilike(query_str)
    if q.strip().isdigit():
        order_filter = order_filter | (Order.id == int(q.strip()))

    orders = (
        db.query(Order)
        .filter(order_filter)
        .limit(5)
        .all()
    )

    return {
        "products": products,
        "users": users,
        "orders": orders,
    }


