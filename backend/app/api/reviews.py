import html
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.api.auth import get_admin_user, get_current_user
from app.db.base import get_db
from app.db.schemas import ReviewCreate, ReviewOut, ReviewStatusUpdate
from app.models.product import Product
from app.models.review import Review, ReviewStatus
from app.models.user import User

router = APIRouter(tags=["reviews"])


def update_product_rating(db: Session, product_id: int) -> None:
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        return
    approved_reviews = (
        db.query(Review)
        .filter(Review.product_id == product_id, Review.status == ReviewStatus.APPROVED)
        .all()
    )
    if not approved_reviews:
        product.rating = 0
        return
    product.rating = round(sum(review.rating for review in approved_reviews) / len(approved_reviews), 1)


def parse_status(value: str) -> ReviewStatus:
    try:
        return ReviewStatus(value.upper())
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Invalid review status") from exc


@router.get("/products/{product_id}/reviews", response_model=list[ReviewOut])
def list_product_reviews(product_id: int, db: Session = Depends(get_db)):
    return (
        db.query(Review)
        .options(joinedload(Review.user), joinedload(Review.product))
        .filter(Review.product_id == product_id, Review.status == ReviewStatus.APPROVED)
        .order_by(Review.created_at.desc(), Review.id.desc())
        .all()
    )


@router.post("/products/{product_id}/reviews", response_model=ReviewOut, status_code=201)
def create_review(
    product_id: int,
    payload: ReviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    if payload.rating < 1 or payload.rating > 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")
    comment = html.escape(payload.comment.strip())
    if not comment:
        raise HTTPException(status_code=400, detail="Comment is required")

    review = (
        db.query(Review)
        .filter(Review.product_id == product_id, Review.user_id == current_user.id)
        .first()
    )
    if review:
        review.rating = payload.rating
        review.comment = comment
        review.status = ReviewStatus.PENDING
    else:
        review = Review(
            product_id=product_id,
            user_id=current_user.id,
            rating=payload.rating,
            comment=comment,
            status=ReviewStatus.PENDING,
        )
        db.add(review)

    db.commit()
    db.refresh(review)
    try:
        from app.services.notification_service import create_notification
        create_notification(
            db,
            title="Nouveau commentaire client",
            message=f"{current_user.name} a laissé une note de {review.rating}/5 pour le produit '{product.name}'.",
            notification_type="REVIEW"
        )
    except Exception:
        pass
    return review


@router.get("/api/admin/reviews", response_model=list[ReviewOut])
def list_admin_reviews(db: Session = Depends(get_db), _: User = Depends(get_admin_user)):
    return (
        db.query(Review)
        .options(joinedload(Review.user), joinedload(Review.product))
        .order_by(Review.created_at.desc(), Review.id.desc())
        .all()
    )


@router.put("/api/admin/reviews/{review_id}", response_model=ReviewOut)
def update_review_status(
    review_id: int,
    payload: ReviewStatusUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    review = db.query(Review).filter(Review.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")

    review.status = parse_status(payload.status)
    update_product_rating(db, review.product_id)
    db.commit()
    db.refresh(review)
    return review


@router.delete("/api/admin/reviews/{review_id}", status_code=204)
def delete_review(
    review_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    review = db.query(Review).filter(Review.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    product_id = review.product_id
    db.delete(review)
    update_product_rating(db, product_id)
    db.commit()
