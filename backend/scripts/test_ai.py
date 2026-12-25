import os
import sys
from pathlib import Path

from dotenv import load_dotenv

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

load_dotenv()

from fastapi.testclient import TestClient

from app.db.base import SessionLocal
from app.main import app
from app.models.product import Product
from app.services.ai_service import (
    QdrantClient,
    SentenceTransformer,
    build_style_profile,
    genai,
    intelligent_search,
    rank_products,
)

QUIZ = {
    "aesthetic": "minimalist",
    "interest": "tech",
    "budget": "premium",
    "occasion": "work",
    "priority": "innovation",
}


def section(title: str) -> None:
    print(f"\n=== {title} ===")


def ok(message: str) -> None:
    print(f"[OK] {message}")


def warn(message: str) -> None:
    print(f"[WARN] {message}")


def test_configuration() -> None:
    section("Configuration")
    print(f"EMBEDDING_MODEL={os.getenv('EMBEDDING_MODEL', 'sentence-transformers/all-MiniLM-L6-v2')}")
    print(f"QDRANT_URL={os.getenv('QDRANT_URL', '') or 'in-memory fallback'}")
    print(f"QDRANT_COLLECTION={os.getenv('QDRANT_COLLECTION', 'products')}")
    print(f"GEMINI_MODEL={os.getenv('GEMINI_MODEL', 'gemini-2.5-flash')}")

    if SentenceTransformer is None:
        warn("sentence-transformers is not installed; lexical fallback will be used.")
    else:
        ok("sentence-transformers dependency is available")

    if QdrantClient is None:
        warn("qdrant-client is not installed; recommendation/search will use local scoring fallback.")
    else:
        ok("qdrant-client dependency is available")

    if genai is None:
        warn("google-genai is not installed; chatbot will use local fallback.")
    elif not os.getenv("GEMINI_API_KEY", "").strip():
        warn("GEMINI_API_KEY is missing; chatbot will use local fallback.")
    else:
        ok("Gemini API key is configured")


def test_local_ai_engine() -> None:
    section("Local and vector AI engine")
    profile = build_style_profile(QUIZ)
    ok(f"Profile generated: {profile['style_name']}")
    print(f"summary: {profile['summary']}")
    print(f"keywords: {profile['keywords'][:8]}")

    with SessionLocal() as db:
        products = db.query(Product).all()
        recs = rank_products(products, profile, 3)
        ok("Recommendations: " + ", ".join(product.name for product in recs))

        search_results = intelligent_search(products, "watch", profile, 3)
        ok("Search results: " + ", ".join(product.name for product in search_results))


def test_api_endpoints() -> None:
    section("API endpoints")
    client = TestClient(app)

    quiz_response = client.post("/api/ai/style-quiz", json=QUIZ)
    assert quiz_response.status_code == 200, quiz_response.text
    profile = quiz_response.json()["profile"]
    ok(f"POST /api/ai/style-quiz -> {profile['style_name']}")

    rec_response = client.post(
        "/api/ai/recommendations",
        json={"profile": profile, "limit": 3},
    )
    assert rec_response.status_code == 200, rec_response.text
    ok("POST /api/ai/recommendations -> " + ", ".join(p["name"] for p in rec_response.json()))

    search_response = client.post(
        "/api/ai/search",
        json={"q": "watch", "profile": profile},
    )
    assert search_response.status_code == 200, search_response.text
    ok("POST /api/ai/search -> " + ", ".join(p["name"] for p in search_response.json()[:3]))

    chat_response = client.post(
        "/api/ai/chat",
        json={"message": "Je cherche une montre elegante", "profile": profile},
    )
    assert chat_response.status_code == 200, chat_response.text
    data = chat_response.json()
    ok(f"POST /api/ai/chat -> provider={data['provider']} ai_powered={data['ai_powered']}")
    print(f"reply: {data['reply']}")


def main() -> int:
    print("EcommerceIntel AI stack test suite")
    test_configuration()
    test_local_ai_engine()
    test_api_endpoints()
    section("Summary")
    ok("AI endpoints are operational with the new stack.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
