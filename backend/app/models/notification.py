import enum

from sqlalchemy import Column, DateTime, Enum, Integer, String, Text, Boolean, func

from app.db.base import Base


class NotificationType(str, enum.Enum):
    ORDER = "ORDER"
    STOCK = "STOCK"
    CONTACT = "CONTACT"
    REVIEW = "REVIEW"
    USER = "USER"


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    type = Column(Enum(NotificationType), nullable=False)
    read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
