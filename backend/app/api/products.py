import os
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session
try:
    import vercel_blob
except ImportError:
    from vercel import blob as vercel_blob

from app.db.base import get_db
from app.api.auth import get_admin_user
from app.db.schemas import ProductCreate, ProductOut, ProductUpdate
from app.models.product import Product
from app.models.category import Category


def ensure_category(db, name):
    if not name or not name.strip():
        raise HTTPException(422, "Catégorie obligatoire")
    if not db.query(Category).filter(Category.name == name).first():
        db.add(Category(name=name))

from app.models.user import User

router = APIRouter(prefix="/products", tags=["products"])

MAX_IMAGE_SIZE = 5 * 1024 * 1024  # 5 MB

ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
}


def save_product_image(file: UploadFile) -> str:
    """Upload an image to Vercel Blob and return its public URL."""

    extension = ALLOWED_IMAGE_TYPES.get(file.content_type or "")
    if not extension:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Upload a JPG, PNG, WebP, or GIF image",
        )

    contents = file.file.read(MAX_IMAGE_SIZE + 1)

    if not contents:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image is required",
        )

    if len(contents) > MAX_IMAGE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image must be 5 MB or smaller",
        )

    filename = f"uploads/{uuid4().hex}{extension}"

    if os.getenv("BLOB_READ_WRITE_TOKEN"):
        result = vercel_blob.put(
            filename,
            contents,
            {"access": "public", "contentType": file.content_type},
        )
        return result["url"]

    # Local fallback: save directly into frontend/public/images/uploads/
    local_dir = Path(__file__).resolve().parents[3] / "frontend" / "public" / "images" / "uploads"
    local_dir.mkdir(parents=True, exist_ok=True)
    saved_name = f"{uuid4().hex}{extension}"
    (local_dir / saved_name).write_bytes(contents)
    return f"/images/uploads/{saved_name}"


@router.get("", response_model=list[ProductOut])
def list_products(
    category: str | None = None,
    store_gender: str | None = None,
    store_section: str | None = None,
    q: str | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Product)
    if category:
        query = query.filter(Product.category == category)
    if store_gender:
        sg = store_gender.strip().lower()
        query = query.filter((Product.store_gender == sg) | (Product.store_gender == "mixte"))
    if store_section:
        query = query.filter(Product.store_section == store_section.strip().lower())
    if q:
        query = query.filter(Product.name.ilike(f"%{q}%"))
    return query.order_by(Product.featured.desc(), Product.id.asc()).all()


@router.post("/upload-image")
def upload_product_image(
    file: UploadFile = File(...),
    _: User = Depends(get_admin_user),
):
    return {"image": save_product_image(file)}


@router.get("/{product_id}", response_model=ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.post("", response_model=ProductOut, status_code=201)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    product = Product(**payload.model_dump())
    ensure_category(db, product.category)
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@router.put("/{product_id}", response_model=ProductOut)
def update_product(
    product_id: int,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(product, key, value)
    with db.no_autoflush:
        ensure_category(db, product.category)
    db.commit()
    db.refresh(product)
    return product


@router.delete("/{product_id}", status_code=204)
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(product)
    db.commit()