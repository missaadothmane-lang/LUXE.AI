"""
Script to add the 3 hoodie products to the existing database.
Run once from the backend/ directory:
    python scripts/add_hoodies.py
"""

import sys
import os

os.environ["DISABLE_SQLALCHEMY_CEXT"] = "1"

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from dotenv import load_dotenv
load_dotenv()

from app.db.base import SessionLocal
from app.models.product import Product

HOODIES = [
    {
        "name": "Dual Hood Oversized Sweatshirt",
        "description": "Oversized hoodie with a contrasting white inner hood. Dropped shoulders, kangaroo pocket and ribbed cuffs for a relaxed streetwear silhouette.",
        "category": "Fashion",
        "price": 79.0,
        "image": "/images/hoodie-grey.webp",
        "rating": 4.7,
        "stock": 25,
        "featured": True,
    },
    {
        "name": "Village Royale Collegiate Sweatshirt",
        "description": "Cream crewneck sweatshirt with vintage collegiate script print, crest logo and sleeve number detailing. Authentically designed for slow afternoons.",
        "category": "Fashion",
        "price": 69.0,
        "image": "/images/hoodie-cream.webp",
        "rating": 4.6,
        "stock": 30,
        "featured": True,
    },
    {
        "name": "Trackhawks Demons Washed Hoodie",
        "description": "Acid-washed blue hoodie with bold retro varsity graphic print. Relaxed fit with kangaroo pocket and ribbed hem — vintage college aesthetic.",
        "category": "Fashion",
        "price": 85.0,
        "image": "/images/hoodie-blue.webp",
        "rating": 4.8,
        "stock": 20,
        "featured": True,
    },
]


def main():
    with SessionLocal() as db:
        existing_names = {name for (name,) in db.query(Product.name).all()}
        added = []
        for hoodie in HOODIES:
            if hoodie["name"] not in existing_names:
                db.add(Product(**hoodie))
                added.append(hoodie["name"])
        db.commit()
        if added:
            print(f"✅ Added {len(added)} hoodies:")
            for name in added:
                print(f"   • {name}")
        else:
            print("ℹ️  All hoodies already exist in the database — nothing to do.")


if __name__ == "__main__":
    main()
