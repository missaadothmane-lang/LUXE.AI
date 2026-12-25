from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.db.schemas import ProductOut
from app.models.product import Product
from app.services.ai_service import score_recommendation

router = APIRouter(prefix="/recommendations", tags=["recommendations"])


@router.get("", response_model=list[ProductOut])
def recommendations(db: Session = Depends(get_db)):
    products = db.query(Product).all()
    return sorted(products, key=score_recommendation, reverse=True)[:4]

