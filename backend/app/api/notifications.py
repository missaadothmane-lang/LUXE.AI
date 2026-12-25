from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

from app.api.auth import get_admin_user
from app.db.base import get_db
from app.models.notification import Notification, NotificationType
from app.models.user import User

router = APIRouter(prefix="/api/admin/notifications", tags=["notifications"])


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    message: str
    type: NotificationType
    read: bool
    created_at: datetime


@router.get("", response_model=list[NotificationOut])
def get_notifications(db: Session = Depends(get_db), _: User = Depends(get_admin_user)):
    """
    Get all notifications, ordered by creation date descending.
    """
    return db.query(Notification).order_by(Notification.created_at.desc(), Notification.id.desc()).all()


@router.post("/{notification_id}/read", response_model=NotificationOut)
def mark_as_read(
    notification_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    """
    Mark a specific notification as read.
    """
    notification = db.query(Notification).filter(Notification.id == notification_id).first()
    if not notification:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")
    notification.read = True
    db.commit()
    db.refresh(notification)
    return notification


@router.post("/read-all")
def mark_all_as_read(db: Session = Depends(get_db), _: User = Depends(get_admin_user)):
    """
    Mark all unread notifications as read.
    """
    db.query(Notification).filter(Notification.read == False).update({"read": True}, synchronize_session=False)
    db.commit()
    return {"message": "All notifications marked as read"}


@router.delete("/{notification_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_notification(
    notification_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    """
    Delete a specific notification.
    """
    notification = db.query(Notification).filter(Notification.id == notification_id).first()
    if not notification:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")
    db.delete(notification)
    db.commit()


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def delete_all_notifications(db: Session = Depends(get_db), _: User = Depends(get_admin_user)):
    """
    Delete all notifications.
    """
    db.query(Notification).delete(synchronize_session=False)
    db.commit()
