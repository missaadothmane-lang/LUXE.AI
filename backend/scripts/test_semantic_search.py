import sys
from pathlib import Path
from dotenv import load_dotenv

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
load_dotenv()

# Import app to ensure all models (like CartItem, OrderItem, etc.) are registered in SQLAlchemy mapper
from app.main import app
from app.db.base import SessionLocal
from app.models.product import Product
from app.services.ai_service import intelligent_search


def test_semantic_searches():
    print("=== Testing Semantic Search Improvements ===")

    with SessionLocal() as db:
        products = db.query(Product).all()
        print(f"Total products found: {len(products)}")

        # Test 1: Searching for "timepiece" (matches Titanium Series Watch description)
        results = intelligent_search(products, "timepiece", None, limit=3)
        print("\nTest 1: Search query 'timepiece' (should match watch description)")
        for idx, p in enumerate(results):
            print(f"  {idx + 1}. {p.name} - {p.description}")
        assert any("Watch" in p.name for p in results[:1]), "Titanium Series Watch should be top match for 'timepiece'"

        # Test 2: Searching for "mechanical keyboard"
        results = intelligent_search(products, "mechanical keyboard", None, limit=3)
        print("\nTest 2: Search query 'mechanical keyboard'")
        for idx, p in enumerate(results):
            print(f"  {idx + 1}. {p.name} - {p.description}")
        assert any("Keyboard" in p.name for p in results[:1]), "Alloy Core Keyboard should be top match"

        # Test 3: Search with profile pollution check
        # Let's mock a style profile that strongly prefers Fashion/wool items
        fashion_profile = {
            "style_name": "Timeless Classic",
            "summary": "You love high quality merino wool and heritage pieces.",
            "keywords": ["merino", "wool", "overcoat", "tailored", "brushed"],
            "categories": ["Fashion"],
            "min_price": 0,
            "max_price": 5000
        }

        # If we search for "keyboard" with this profile, it should still return the keyboard, NOT fashion overcoat!
        results = intelligent_search(products, "keyboard", fashion_profile, limit=3)
        print("\nTest 3: Search query 'keyboard' with a heavy Fashion/wool Style Profile")
        for idx, p in enumerate(results):
            print(f"  {idx + 1}. {p.name} - {p.description}")
        
        # Verify that keyboard is the top result
        top_product = results[0] if results else None
        assert top_product and "Keyboard" in top_product.name, f"Top match should be keyboard, got {top_product.name if top_product else 'None'}"
        print("[OK] Test passed! Search was not polluted by Style Profile keywords.")


if __name__ == "__main__":
    try:
        test_semantic_searches()
        print("\nALL SEMANTIC SEARCH TESTS PASSED SUCCESSFULLY!")
    except AssertionError as e:
        print(f"\n[FAIL] Test assertion failed: {e}")
        sys.exit(1)
    except Exception as e:
        print(f"\n[ERROR] An unexpected error occurred: {e}")
        sys.exit(1)
