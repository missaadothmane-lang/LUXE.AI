from sqlalchemy.orm import Session

from app.models.category import Category
from app.models.product import Product

SEED_CATEGORIES = [
    {"name": "Electronics", "description": "Precision engineered tech"},
    {"name": "Fashion", "description": "Luxury essentials"},
    {"name": "Beauty", "description": "Fragrances and refined skincare"},
    {"name": "Home", "description": "Modern living"},
    {"name": "Books", "description": "Curated reads"},
    {"name": "Sports", "description": "Performance gear"},
]

SEED_PRODUCTS = [
    {
        "name": "Titanium Series Watch",
        "description": "A precise titanium timepiece with sapphire glass and a clean everyday profile.",
        "category": "Electronics",
        "price": 1250,
        "image": "/images/watch1.jpg",
        "rating": 4.9,
        "stock": 12,
        "featured": True,
    },
    {
        "name": "Essence Nuit Fragrance",
        "description": "Warm amber, cedar, and citrus layered into a polished evening fragrance.",
        "category": "Beauty",
        "price": 210,
        "image": "/images/perfume.jpg",
        "rating": 4.7,
        "stock": 20,
        "featured": True,
    },
    {
        "name": "Studio Pro ANC",
        "description": "Wireless noise-cancelling headphones tuned for focused work and deep listening.",
        "category": "Electronics",
        "price": 450,
        "image": "/images/headphone.jpg",
        "rating": 4.8,
        "stock": 18,
        "featured": True,
    },
    {
        "name": "Merino Wool Overcoat",
        "description": "Tailored merino overcoat with a structured drape and soft brushed finish.",
        "category": "Fashion",
        "price": 450,
        "image": "/images/coat.jpg",
        "rating": 4.6,
        "stock": 9,
        "featured": False,
    },
    {
        "name": "Luna Bangle Watch",
        "description": "Slim bracelet watch with a minimal dial and polished steel case.",
        "category": "Fashion",
        "price": 320,
        "image": "/images/watch2.jpg",
        "rating": 4.5,
        "stock": 16,
        "featured": False,
    },
    {
        "name": "Aero Frame Shades",
        "description": "Lightweight acetate sunglasses with gradient lenses and balanced geometry.",
        "category": "Fashion",
        "price": 185,
        "image": "/images/glasses.jpg",
        "rating": 4.4,
        "stock": 22,
        "featured": False,
    },
    {
        "name": "Alloy Core Keyboard",
        "description": "Low-profile mechanical keyboard with an aluminum frame and tactile switches.",
        "category": "Electronics",
        "price": 299,
        "image": "/images/keyboard.jpg",
        "rating": 4.7,
        "stock": 14,
        "featured": False,
    },
    {
        "name": "Dual Hood Oversized Sweatshirt",
        "description": "Oversized hoodie with a contrasting white inner hood. Dropped shoulders, kangaroo pocket and ribbed cuffs for a relaxed streetwear silhouette.",
        "category": "Fashion",
        "price": 79,
        "image": "/images/hoodie-grey.webp",
        "rating": 4.7,
        "stock": 25,
        "featured": True,
    },
    {
        "name": "Village Royale Collegiate Sweatshirt",
        "description": "Cream crewneck sweatshirt with vintage collegiate script print, crest logo and sleeve number detailing. Authentically designed for slow afternoons.",
        "category": "Fashion",
        "price": 69,
        "image": "/images/hoodie-cream.webp",
        "rating": 4.6,
        "stock": 30,
        "featured": True,
    },
    {
        "name": "Trackhawks Demons Washed Hoodie",
        "description": "Acid-washed blue hoodie with bold retro varsity graphic print. Relaxed fit with kangaroo pocket and ribbed hem — vintage college aesthetic.",
        "category": "Fashion",
        "price": 85,
        "image": "/images/hoodie-blue.webp",
        "rating": 4.8,
        "stock": 20,
        "featured": True,
    },
]


def seed_products(db: Session) -> None:
    if db.query(Product).count():
        return
    db.add_all(Product(**product) for product in SEED_PRODUCTS)
    db.commit()


def seed_categories(db: Session) -> None:
    if db.query(Category).count():
        return

    descriptions = {item["name"]: item["description"] for item in SEED_CATEGORIES}
    names = {item["name"] for item in SEED_CATEGORIES}
    names.update(name for (name,) in db.query(Product.category).distinct().all())

    for name in sorted(names):
        db.add(
            Category(
                name=name,
                description=descriptions.get(name, f"Browse our {name} collection"),
            )
        )
    db.commit()

