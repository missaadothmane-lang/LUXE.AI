import html
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from sqlalchemy.orm import Session

from app.api.auth import get_admin_user
from app.db.base import get_db
from app.models.contact_message import ContactMessage
from app.models.user import User

router = APIRouter(prefix="/api/contact", tags=["contact"])


class ContactMessageCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    subject: str = Field(..., min_length=2, max_length=160)
    message: str = Field(..., min_length=10, max_length=5000)


class ContactMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    subject: str
    message: str
    created_at: datetime


@router.post("", response_model=ContactMessageResponse, status_code=status.HTTP_201_CREATED)
def create_contact_message(payload: ContactMessageCreate, db: Session = Depends(get_db)):
    data = payload.model_dump()
    cleaned = {
        key: html.escape(value.strip()) if isinstance(value, str) and key != "email" else (value.strip() if isinstance(value, str) else value)
        for key, value in data.items()
    }
    if not cleaned["message"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Message is required")

    contact_message = ContactMessage(**cleaned)
    db.add(contact_message)
    db.commit()
    db.refresh(contact_message)
    try:
        from app.services.notification_service import create_notification
        create_notification(
            db,
            title="Nouveau message de contact",
            message=f"Message de {contact_message.name} ({contact_message.email}) : {contact_message.subject}",
            notification_type="CONTACT"
        )
    except Exception:
        pass
    return contact_message


@router.get("", response_model=list[ContactMessageResponse])
def list_contact_messages(db: Session = Depends(get_db), _: User = Depends(get_admin_user)):
    return db.query(ContactMessage).order_by(ContactMessage.created_at.desc(), ContactMessage.id.desc()).all()


@router.delete("/{message_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contact_message(
    message_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    contact_message = db.query(ContactMessage).filter(ContactMessage.id == message_id).first()
    if not contact_message:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contact message not found")
    db.delete(contact_message)
    db.commit()
