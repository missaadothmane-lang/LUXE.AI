from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, field_validator


StoreGenderType = Literal["homme", "femme", "mixte"]
StoreSectionType = Literal["hoodies", "vestes", "pantalons", "accessoires"]


def _normalize_store_gender(v: str | None) -> str | None:
    if v is None:
        return None
    s = v.strip().lower()
    if not s:
        return None
    aliases = {"men": "homme", "male": "homme", "women": "femme", "woman": "femme", "famme": "femme", "unisex": "mixte", "both": "mixte", "all": "mixte"}
    return aliases.get(s, s)


def _normalize_store_section(v: str | None) -> str | None:
    if v is None:
        return None
    s = v.strip().lower()
    if not s:
        return None
    aliases = {
        "hoodie": "hoodies",
        "sweatshirt": "hoodies",
        "veste": "vestes",
        "jacket": "vestes",
        "coat": "vestes",
        "manteau": "vestes",
        "pantalon": "pantalons",
        "pants": "pantalons",
        "trousers": "pantalons",
        "accessoire": "accessoires",
        "accessory": "accessoires",
        "accessories": "accessoires",
    }
    return aliases.get(s, s)


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str


class UserProfileUpdate(BaseModel):
    name: str | None = None
    email: EmailStr | None = None
    address: str | None = None
    city: str | None = None
    password: str | None = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str
    status: str = "ACTIVE"
    address: str | None = None
    city: str | None = None
    created_at: datetime | None = None

    class Config:
        from_attributes = True


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ShippingSettings(BaseModel):
    shipping_fee: float = 0


class ProductOut(BaseModel):
    id: int
    name: str
    description: str
    category: str
    price: float
    image: str
    rating: float
    stock: int
    featured: bool
    store_gender: str | None = None
    store_section: str | None = None

    class Config:
        from_attributes = True


class ProductCreate(BaseModel):
    name: str
    description: str
    category: str
    price: float
    image: str
    rating: float = 4.5
    stock: int = 0
    featured: bool = False
    store_gender: StoreGenderType | None = None
    store_section: StoreSectionType | None = None

    @field_validator("store_gender", mode="before")
    @classmethod
    def normalize_gender(cls, v: str | None) -> str | None:
        return _normalize_store_gender(v)

    @field_validator("store_section", mode="before")
    @classmethod
    def normalize_section(cls, v: str | None) -> str | None:
        return _normalize_store_section(v)


class ProductUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    category: str | None = None
    price: float | None = None
    image: str | None = None
    rating: float | None = None
    stock: int | None = None
    featured: bool | None = None
    store_gender: StoreGenderType | None = None
    store_section: StoreSectionType | None = None

    @field_validator("store_gender", mode="before")
    @classmethod
    def normalize_gender(cls, v: str | None) -> str | None:
        return _normalize_store_gender(v)

    @field_validator("store_section", mode="before")
    @classmethod
    def normalize_section(cls, v: str | None) -> str | None:
        return _normalize_store_section(v)


class ReviewCreate(BaseModel):
    rating: int
    comment: str


class ReviewStatusUpdate(BaseModel):
    status: str


class ReviewProductOut(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True


class ReviewUserOut(BaseModel):
    id: int
    name: str
    email: EmailStr

    class Config:
        from_attributes = True


class ReviewOut(BaseModel):
    id: int
    product_id: int
    user_id: int
    rating: int
    comment: str
    status: str
    created_at: datetime | None = None
    user: ReviewUserOut | None = None
    product: ReviewProductOut | None = None

    class Config:
        from_attributes = True


class CartItemCreate(BaseModel):
    product_id: int
    quantity: int = 1


class CartItemOut(BaseModel):
    id: int
    product: ProductOut
    quantity: int

    class Config:
        from_attributes = True
