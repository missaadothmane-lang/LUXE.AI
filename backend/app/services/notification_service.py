from sqlalchemy.orm import Session

from app.models.notification import Notification, NotificationType


def create_notification(
    db: Session,
    title: str,
    message: str,
    notification_type: NotificationType | str,
    *, commit: bool = True,
) -> Notification:
    """
    Creates a new notification and saves it to the database.
    """
    if isinstance(notification_type, str):
        notification_type = NotificationType(notification_type.upper())

    # Optional check: Avoid duplicate unread stock warning for the same message
    if notification_type == NotificationType.STOCK:
        existing = (
            db.query(Notification)
            .filter(
                Notification.type == NotificationType.STOCK,
                Notification.message == message,
                Notification.read == False,
            )
            .first()
        )
        if existing:
            return existing

    notification = Notification(
        title=title,
        message=message,
        type=notification_type,
        read=False,
    )
    db.add(notification)
    if commit:
        db.commit()
        db.refresh(notification)
    return notification
