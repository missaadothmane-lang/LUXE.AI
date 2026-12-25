from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.auth import get_admin_user
from app.db.base import get_db
from app.db.schemas import ShippingSettings
from app.models.setting import AppSetting
from app.models.user import User

router = APIRouter(tags=["settings"])

SHIPPING_FEE_KEY = "shipping_fee"


def get_shipping_fee(db: Session) -> float:
    setting = db.query(AppSetting).filter(AppSetting.key == SHIPPING_FEE_KEY).first()
    if not setting:
        return 0
    try:
        return max(float(setting.value), 0)
    except ValueError:
        return 0


@router.get("/api/settings/shipping", response_model=ShippingSettings)
def read_shipping_settings(db: Session = Depends(get_db)):
    return ShippingSettings(shipping_fee=get_shipping_fee(db))


@router.get("/api/admin/settings/shipping", response_model=ShippingSettings)
def read_admin_shipping_settings(
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    return ShippingSettings(shipping_fee=get_shipping_fee(db))


@router.put("/api/admin/settings/shipping", response_model=ShippingSettings)
def update_shipping_settings(
    payload: ShippingSettings,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    if payload.shipping_fee < 0:
        raise HTTPException(status_code=400, detail="Shipping fee cannot be negative")

    setting = db.query(AppSetting).filter(AppSetting.key == SHIPPING_FEE_KEY).first()
    if setting:
        setting.value = str(payload.shipping_fee)
    else:
        db.add(AppSetting(key=SHIPPING_FEE_KEY, value=str(payload.shipping_fee)))

    db.commit()
    return ShippingSettings(shipping_fee=payload.shipping_fee)
