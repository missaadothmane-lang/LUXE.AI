import sys
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.services import ai_service


def product(
    product_id: int,
    name: str,
    category: str,
    price: float,
    description: str,
    stock: int = 10,
    featured: bool = False,
    rating: float = 4.5,
) -> SimpleNamespace:
    return SimpleNamespace(
        id=product_id,
        name=name,
        category=category,
        price=price,
        description=description,
        image="/images/test.jpg",
        stock=stock,
        featured=featured,
        rating=rating,
    )


def assert_names(products: list[SimpleNamespace]) -> list[str]:
    return [item.name for item in products]


def main() -> int:
    ai_service._qdrant_rank_products = lambda products, query_text, limit: []

    catalog = [
        product(1, "Studio ANC Headphones", "Electronics", 280, "wireless audio tech anc", featured=True, rating=4.7),
        product(2, "Budget Travel Speaker", "Electronics", 90, "portable wireless travel sound", rating=4.1),
        product(3, "Luxury Wool Overcoat", "Fashion", 650, "minimalist merino wool coat", featured=True, rating=4.9),
        product(4, "Sold Out Smart Watch", "Electronics", 250, "watch wearable tech", stock=0, rating=5.0),
        product(5, "Desk Lamp Pro", "Home", 220, "studio desk lighting for work", rating=4.8),
    ]

    profile = ai_service.build_style_profile(
        {
            "aesthetic": "minimalist",
            "interest": "Electronics",
            "budget": "budget:0:300",
            "occasion": "work",
            "priority": "innovation",
        },
        catalog,
        ["Electronics", "Fashion", "Home", "Ceramics"],
    )

    ranked = ai_service.rank_products(catalog, profile, 5)
    names = assert_names(ranked)
    assert names[0] == "Studio ANC Headphones", names
    assert names[:2] == ["Studio ANC Headphones", "Budget Travel Speaker"], names
    assert "Desk Lamp Pro" in names, names
    assert "Sold Out Smart Watch" not in names, names
    print("[OK] category match ranks first, budget boosts, and stocked products are preferred")

    only_oos = [product(6, "Unavailable Headphones", "Electronics", 199, "anc tech", stock=0)]
    assert ai_service.rank_products(only_oos, profile, 3)[0].name == "Unavailable Headphones"
    print("[OK] out-of-stock products appear only when no stocked products exist")

    no_exact_profile = ai_service.build_style_profile(
        {
            "aesthetic": "creative",
            "interest": "Ceramics",
            "budget": "budget:0:250",
            "occasion": "everyday",
            "priority": "design",
        },
        catalog,
        ["Ceramics"],
    )
    fallback = ai_service.rank_products(catalog, no_exact_profile, 3)
    assert fallback, "fallback returned no products"
    assert all(item.stock > 0 for item in fallback), assert_names(fallback)
    print("[OK] fallback returns related stocked products when no exact category exists")

    steps = ai_service.build_quiz_steps(catalog, ["Ceramics"])
    interest_values = {option["value"] for option in steps[1]["options"]}
    assert "Ceramics" in interest_values, interest_values
    dynamic_profile = ai_service.build_style_profile(
        {
            "aesthetic": "classic",
            "interest": "Ceramics",
            "budget": "premium",
            "occasion": "travel",
            "priority": "quality",
        },
        catalog,
        ["Ceramics"],
    )
    assert dynamic_profile["categories"] == ["Ceramics"], dynamic_profile
    print("[OK] dynamic admin categories are included in quiz and profile")

    search_results = ai_service.intelligent_search(catalog, "anc studio", profile, 3)
    search_names = assert_names(search_results)
    assert search_names[0] == "Studio ANC Headphones", search_names
    print("[OK] AI search matches name, category, description, and profile keywords")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
