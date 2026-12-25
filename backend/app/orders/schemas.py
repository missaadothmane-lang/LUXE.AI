from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.order import OrderStatus


class OrderItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(..., gt=0)


class OrderCreate(BaseModel):
    items: list[OrderItemCreate] | None = None
    full_name: str | None = None
    email: EmailStr | None = None
    address: str | None = None
    city: str | None = None


class OrderUpdate(BaseModel):
    customer_name: str | None = None
    email: EmailStr | None = None
    address: str | None = None
    city: str | None = None
    total: float | None = None
    status: OrderStatus | None = None


class OrderItemProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    image: str | None = None


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    quantity: int
    price: float
    product: OrderItemProductResponse | None = None


class OrderUserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int | None = None
    total_price: float
    shipping_fee: float = 0
    status: OrderStatus
    created_at: datetime
    items: list[OrderItemResponse] = []
    customer_name: str | None = None
    email: str | None = None
    address: str | None = None
    city: str | None = None
    total: float | None = None
    user: OrderUserResponse | None = None


class OrderUpdateStatus(BaseModel):
    status: OrderStatus
