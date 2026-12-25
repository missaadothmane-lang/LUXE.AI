from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.categories.schemas import CategoryCreate, CategoryResponse, CategoryUpdate
from app.models.category import Category
from app.models.product import Product


def create_category(db: Session, payload: CategoryCreate) -> CategoryResponse:
    _ensure_unique_name(db, payload.name)
    category = Category(
        name=payload.name,
        description=payload.description,
        image=payload.image,
    )
    db.add(category)
    db.commit()
    db.refresh(category)
    return CategoryResponse(
        id=category.id,
        name=category.name,
        description=category.description,
        image=category.image,
        created_at=category.created_at,
        product_count=0,
    )


def list_categories(db: Session) -> list[CategoryResponse]:
    rows = (
        db.query(
            Category,
            func.count(Product.id).label("product_count"),
        )
        .outerjoin(Product, Product.category == Category.name)
        .group_by(Category.id)
        .order_by(Category.name.asc())
        .all()
    )
    return [
        CategoryResponse(
            id=category.id,
            name=category.name,
            description=category.description,
            image=category.image,
            created_at=category.created_at,
            product_count=product_count,
        )
        for category, product_count in rows
    ]


def get_category(db: Session, category_id: int) -> CategoryResponse:
    row = (
        db.query(
            Category,
            func.count(Product.id).label("product_count"),
        )
        .outerjoin(Product, Product.category == Category.name)
        .filter(Category.id == category_id)
        .group_by(Category.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
    category, product_count = row
    return CategoryResponse(
        id=category.id,
        name=category.name,
        description=category.description,
        image=category.image,
        created_at=category.created_at,
        product_count=product_count,
    )


def update_category(db: Session, category_id: int, payload: CategoryUpdate) -> CategoryResponse:
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found")
    data = payload.model_dump(exclude_unset=True)
    if "name" in data and data["name"] != category.name:
        _ensure_unique_name(db, data["name"], category_id=category_id)
        db.query(Product).filter(Product.category == category.name).update(
            {"category": data["name"]},
            synchronize_session=False,
        )
    for key, value in data.items():
        setattr(category, key, value)
    db.commit()
    db.refresh(category)
    return get_category(db, category_id)


def delete_category(db: Session, category_id: int, move_to_id: int | None = None) -> None:
    if move_to_id == category_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Choisissez une autre catégorie.")
    category_ids = [category_id] if move_to_id is None else [category_id, move_to_id]
    categories = {
        category.id: category
        for category in db.query(Category).filter(Category.id.in_(category_ids)).order_by(Category.id).with_for_update()
    }
    category = categories.get(category_id)
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cette catégorie n’existe plus.")

    products = db.query(Product).filter(Product.category == category.name)
    if move_to_id is not None:
        destination = categories.get(move_to_id)
        if not destination:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="La catégorie de destination n’existe plus.")
        products.update({Product.category: destination.name}, synchronize_session=False)
    elif products.first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cette catégorie contient des produits. Choisissez une catégorie de destination.",
        )
    db.delete(category)
    db.commit()


def _ensure_unique_name(db: Session, name: str, category_id: int | None = None) -> None:
    query = db.query(Category).filter(Category.name == name)
    if category_id is not None:
        query = query.filter(Category.id != category_id)
    if query.first():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Category name already exists")
