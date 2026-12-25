from sqlalchemy import Boolean, Column, Float, Integer, String, Text
from sqlalchemy.orm import relationship

from app.db.base import Base


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String, index=True, nullable=False)
    price = Column(Float, nullable=False)
    image = Column(String, nullable=False)
    rating = Column(Float, default=4.5, nullable=False)
    stock = Column(Integer, default=10, nullable=False)
    featured = Column(Boolean, default=False, nullable=False)
    store_gender = Column(String, index=True, nullable=True)
    store_section = Column(String, index=True, nullable=True)

    cart_items = relationship("CartItem", back_populates="product")
    order_items = relationship("OrderItem", back_populates="product")
    reviews = relationship("Review", back_populates="product", cascade="all, delete-orphan")
