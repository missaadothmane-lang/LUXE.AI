from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.api.auth import get_current_admin
from app.api.products import save_product_image
from app.categories import services
from app.categories.schemas import CategoryCreate, CategoryResponse, CategoryUpdate
from app.db.base import get_db
from app.models.user import User

router = APIRouter(tags=["categories"])


@router.post("/api/admin/categories", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: CategoryCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    return services.create_category(db, payload)


@router.get("/api/categories", response_model=list[CategoryResponse])
def read_categories(db: Session = Depends(get_db)):
    return services.list_categories(db)


@router.post("/api/admin/categories/upload-image")
def upload_category_image(
    file: UploadFile = File(...),
    _: User = Depends(get_current_admin),
):
    return {"image": save_product_image(file)}


@router.get("/api/categories/{category_id}", response_model=CategoryResponse)
def read_category(category_id: int, db: Session = Depends(get_db)):
    return services.get_category(db, category_id)


@router.put("/api/admin/categories/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: int,
    payload: CategoryUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    return services.update_category(db, category_id, payload)


@router.delete("/api/admin/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    category_id: int,
    move_to_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_admin),
):
    services.delete_category(db, category_id, move_to_id)
