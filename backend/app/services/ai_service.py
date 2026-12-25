import os
import re
import ssl
import logging
import hashlib
from pathlib import Path
from functools import lru_cache
from itertools import product as cartesian_product

import certifi

from app.models.product import Product

logger = logging.getLogger(__name__)

try:
    from google import genai
    from google.genai import types as genai_types
except ImportError:  # pragma: no cover - optional dependency
    genai = None
    genai_types = None

try:
    from qdrant_client import QdrantClient
    from qdrant_client.http import models as qdrant_models
except ImportError:  # pragma: no cover - optional dependency
    QdrantClient = None
    qdrant_models = None

try:
    from sentence_transformers import SentenceTransformer
except ImportError:  # pragma: no cover - optional dependency
    SentenceTransformer = None

EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
QDRANT_COLLECTION = os.getenv("QDRANT_COLLECTION", "products")

_embedding_model = None
_qdrant_client = None
_gemini_client = None


def _build_ssl_context() -> ssl.SSLContext:
    context = ssl.create_default_context(cafile=certifi.where())
    if hasattr(ssl, "enum_certificates"):
        purpose = ssl.Purpose.SERVER_AUTH
        for store_name in ("ROOT", "CA"):
            for cert, encoding, trust in ssl.enum_certificates(store_name):
                if encoding != "x509_asn" or not (trust is True or purpose.oid in trust):
                    continue
                try:
                    context.load_verify_locations(cadata=ssl.DER_cert_to_PEM_cert(cert))
                except ssl.SSLError:
                    continue
    return context


AESTHETIC_MAP = {
    "minimalist": {
        "keywords": ["clean", "sleek", "titanium", "studio", "minimal", "sculpted", "monograph"],
        "categories": ["Electronics", "Home", "Fashion"],
        "style_name": "Modern Minimalist",
        "phrase": "clean lines, quiet luxury, and uncluttered form",
    },
    "classic": {
        "keywords": ["merino", "wool", "watch", "timeless", "heritage", "overcoat", "tailored", "classic"],
        "categories": ["Fashion", "Sports", "Home"],
        "style_name": "Timeless Classic",
        "phrase": "heritage tailoring, enduring materials, and refined silhouettes",
    },
    "sporty": {
        "keywords": ["sport", "athletic", "performance", "running", "track", "training", "breathable", "knit"],
        "categories": ["Sports", "Fashion"],
        "style_name": "Athletic Sport",
        "phrase": "dynamic movement, technical fabrics, and athletic precision",
    },
    "streetwear": {
        "keywords": ["hoodie", "oversized", "washed", "varsity", "relaxed", "streetwear", "boxy"],
        "categories": ["Fashion", "Sports"],
        "style_name": "Urban Streetwear",
        "phrase": "relaxed oversized proportions and expressive street energy",
    },
    "bold": {
        "keywords": ["statement", "essence", "aero", "oud", "bold", "luxury", "reserve"],
        "categories": ["Fashion", "Beauty"],
        "style_name": "Bold Expressionist",
        "phrase": "confident statement pieces and rich sensory contrasts",
    },
    "creative": {
        "keywords": ["design", "architecture", "monograph", "studio", "innovation", "ceramic", "creative"],
        "categories": ["Books", "Home", "Electronics"],
        "style_name": "Creative Innovator",
        "phrase": "architectural design, artistic curation, and modern originality",
    },
}

INTEREST_MAP = {
    "tech": {"categories": ["Electronics"], "keywords": ["watch", "headphone", "keyboard", "anc", "tech", "earbuds"]},
    "fashion": {"categories": ["Fashion"], "keywords": ["coat", "hoodie", "watch", "glasses", "wool", "style"]},
    "beauty": {"categories": ["Beauty"], "keywords": ["fragrance", "perfume", "serum", "oud", "scent"]},
    "home": {"categories": ["Home"], "keywords": ["living", "home", "lamp", "diffuser", "linen", "comfort"]},
    "books": {"categories": ["Books"], "keywords": ["book", "monograph", "architecture", "journal", "edition"]},
    "sports": {"categories": ["Sports"], "keywords": ["performance", "sport", "athletic", "track", "running", "merino"]},
}

BUDGET_MAP = {
    "accessible": {"min_price": 0, "max_price": 150},
    "premium": {"min_price": 150, "max_price": 350},
    "luxury": {"min_price": 350, "max_price": 5000},
    "all": {"min_price": 0, "max_price": 1_000_000_000.0},
}

OCCASION_MAP = {
    "everyday": ["everyday", "daily", "comfort", "clean", "essential"],
    "work": ["work", "studio", "tailored", "focused", "keyboard", "overcoat"],
    "sport": ["sport", "athletic", "training", "running", "breathable", "track"],
    "evening": ["evening", "oud", "amber", "fragrance", "statement", "polished"],
    "travel": ["travel", "portable", "wireless", "versatile", "journal", "runners"],
}

PRIORITY_KEYWORDS = {
    "quality": ["titanium", "merino", "pro", "heritage", "crafted", "wool"],
    "design": ["aero", "luna", "sculpted", "monograph", "sleek", "architecture"],
    "innovation": ["anc", "keyboard", "earbuds", "studio", "tech", "technical"],
    "comfort": ["wool", "hoodie", "linen", "soft", "comfort", "breathable"],
}

DEFAULT_QUIZ_STEPS = [
    {
        "id": "aesthetic",
        "title": "Quel style vous ressemble le plus ?",
        "options": [
            {"value": "classic", "label": "Classique", "hint": "Coupes intemporelles et belles matières"},
            {"value": "sporty", "label": "Sportif", "hint": "Confort et vêtements techniques"},
            {"value": "minimalist", "label": "Minimaliste", "hint": "Lignes épurées et élégance discrète"},
            {"value": "streetwear", "label": "Streetwear", "hint": "Volumes amples et esprit urbain"},
            {"value": "bold", "label": "Audacieux", "hint": "Pièces fortes et contrastes assumés"},
            {"value": "creative", "label": "Créatif", "hint": "Design original et détails singuliers"},
        ],
    },
    {
        "id": "interest",
        "title": "Quelle catégorie vous intéresse le plus ?",
        "options": [
            {"value": "Fashion", "label": "Mode", "hint": "Vêtements et pièces signature"},
            {"value": "Sports", "label": "Sport", "hint": "Performance et vêtements actifs"},
            {"value": "Electronics", "label": "Électronique", "hint": "Montres, audio et accessoires"},
            {"value": "Beauty", "label": "Beauté", "hint": "Parfums et soins"},
            {"value": "Home", "label": "Maison", "hint": "Objets et essentiels du quotidien"},
            {"value": "Books", "label": "Livres", "hint": "Architecture et design"},
            {"value": "all", "label": "Toutes les catégories", "hint": "Explorer tout le catalogue"},
        ],
    },
    {
        "id": "budget",
        "title": "Quel est votre budget préféré ?",
        "options": [
            {"value": "accessible", "label": "Accessible", "hint": "Jusqu’à 150 $"},
            {"value": "premium", "label": "Premium", "hint": "De 150 à 350 $"},
            {"value": "luxury", "label": "Luxe", "hint": "À partir de 350 $"},
            {"value": "budget:0:max", "label": "Tous budgets", "hint": "Toutes les gammes de prix"},
        ],
    },
    {
        "id": "occasion",
        "title": "Pour quelle occasion cherchez-vous une tenue ?",
        "options": [
            {"value": "everyday", "label": "Quotidien", "hint": "Essentiels faciles à porter"},
            {"value": "work", "label": "Travail", "hint": "Une allure soignée et professionnelle"},
            {"value": "sport", "label": "Sport", "hint": "Mouvement et entraînement"},
            {"value": "evening", "label": "Soirée", "hint": "Sorties et occasions spéciales"},
            {"value": "travel", "label": "Voyage", "hint": "Pièces pratiques et polyvalentes"},
        ],
    },
    {
        "id": "gender",
        "title": "Pour qui composez-vous cette tenue ?",
        "options": [
            {"value": "all", "label": "Mixte", "hint": "Afficher les pièces homme, femme et mixtes"},
            {"value": "homme", "label": "Homme", "hint": "Privilégier les pièces homme et mixtes"},
            {"value": "femme", "label": "Femme", "hint": "Privilégier les pièces femme et mixtes"},
        ],
    },
    {
        "id": "outfit_categories",
        "title": "Quels éléments souhaitez-vous intégrer à votre tenue ? (Choisissez au moins deux)",
        "options": [
            {"value": "hoodies", "label": "Haut", "hint": "Sweat, hoodie ou haut décontracté"},
            {"value": "vestes", "label": "Veste", "hint": "Une couche supplémentaire pour structurer la tenue"},
            {"value": "pantalons", "label": "Pantalon", "hint": "La pièce qui équilibre votre silhouette"},
            {"value": "accessoires", "label": "Accessoires", "hint": "La touche finale de votre look"},
        ],
    },
]

OUTFIT_BUDGETS = {
    "outfit:250": (0, 250, "Jusqu’à 250 $"),
    "outfit:450": (250.01, 450, "De 251 à 450 $"),
    "outfit:700": (450.01, 700, "De 451 à 700 $"),
    "outfit:luxury": (700.01, float("inf"), "Plus de 700 $"),
    "outfit:any": (0, float("inf"), "Sans plafond"),
}


def build_collection_quiz_steps() -> list[dict]:
    def step(id, title, choices):
        return {
            "id": id,
            "title": title,
            "options": [
                {"value": value, "label": label, "hint": hint}
                for value, label, hint in choices
            ],
        }

    sections = [
        ("hoodies", "Un sweat ou un hoodie", "Sweat varsity, hoodie oversized ou mérinos"),
        ("vestes", "Une veste ou un manteau", "Bomber technique, blazer ou manteau en laine"),
        ("pantalons", "Un pantalon", "Chino sable ou pantalon plissé noir"),
        ("accessoires", "Un accessoire", "Lunettes, montre ou parfum"),
    ]
    return [
        step("aesthetic", "Quel look aimeriez-vous porter ?", [
            ("streetwear", "Streetwear et vintage", "Sweats varsity et coupes oversized"),
            ("sporty", "Sport et confort", "Hoodie en mérinos et bomber technique"),
            ("minimalist", "Sobre et minimaliste", "Chino sable et lignes épurées"),
            ("classic", "Chic et structuré", "Blazer en laine et pantalon plissé"),
        ]),
        next(step for step in DEFAULT_QUIZ_STEPS if step["id"] == "occasion"),
        step("primary_piece", "Quelle pièce voulez-vous choisir en premier ?", sections),
        step("outfit_categories", "Avec quoi voulez-vous compléter cette pièce ?", sections),
        step("gender", "Dans quelle sélection souhaitez-vous chercher ?", [
            ("homme", "Homme et mixte", ""),
            ("femme", "Femme et mixte", ""),
            ("all", "Toute la collection", ""),
        ]),
        step("budget", "Quel est votre budget total pour la tenue ?", [
            (value, label, "") for value, (_, _, label) in OUTFIT_BUDGETS.items()
        ]),
    ]


def _get_embedding_model():
    global _embedding_model
    if SentenceTransformer is None:
        return None
    if _embedding_model is False:
        return None
    if _embedding_model is None:
        try:
            local_only = os.getenv("SENTENCE_TRANSFORMERS_LOCAL_ONLY", "true").lower() not in {"0", "false", "no"}
            _embedding_model = SentenceTransformer(EMBEDDING_MODEL, local_files_only=local_only)
        except Exception:
            _embedding_model = False
            return None
    return _embedding_model


@lru_cache(maxsize=1)
def _local_encoder():
    from fastembed import TextEmbedding
    path = Path(__file__).resolve().parents[2] / ".models" / "minilm"
    return TextEmbedding(model_name="sentence-transformers/all-MiniLM-L6-v2",
                         specific_model_path=str(path), threads=2)

def _embed(text: str) -> list[float] | None:
    if os.getenv("PFA_ENCODER") == "minilm":
        try:
            return next(_local_encoder().embed([text])).tolist()
        except Exception as exc:
            logger.warning("Local encoder unavailable: %s", type(exc).__name__)
            return None
    model = _get_embedding_model()
    if model is None or not text.strip():
        return None
    try:
        vector = model.encode(text, normalize_embeddings=True)
        return [float(value) for value in vector.tolist()]
    except Exception:
        return None


def _get_qdrant_client():
    global _qdrant_client
    if QdrantClient is None:
        return None
    if _qdrant_client is None:
        url = os.getenv("QDRANT_URL", "").strip()
        api_key = os.getenv("QDRANT_API_KEY", "").strip() or None
        try:
            _qdrant_client = QdrantClient(url=url, api_key=api_key, timeout=3, check_compatibility=False) if url else QdrantClient(":memory:")
        except Exception:
            return None
    return _qdrant_client


def _get_gemini_client():
    global _gemini_client
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if genai is None or not api_key:
        return None
    if _gemini_client is None:
        try:
            ca_bundle = certifi.where()
            ssl_context = _build_ssl_context()
            os.environ.setdefault("SSL_CERT_FILE", ca_bundle)
            os.environ.setdefault("REQUESTS_CA_BUNDLE", ca_bundle)
            http_options = None
            if genai_types is not None:
                http_options = genai_types.HttpOptions(
                    timeout=15000,
                    clientArgs={"verify": ssl_context},
                    asyncClientArgs={"verify": ssl_context},
                )
            _gemini_client = genai.Client(api_key=api_key, http_options=http_options)
        except Exception:
            return None
    return _gemini_client


def _product_text(product: Product) -> str:
    extra = " ".join(part for part in (getattr(product, "store_gender", None), getattr(product, "store_section", None)) if part)
    return f"{product.name}. {product.category}. {product.description}. {extra}".strip()


def _profile_text(profile: dict | None) -> str:
    if not profile:
        return "popular ecommerce products"
    return " ".join(
        [
            str(profile.get("style_name", "")),
            str(profile.get("summary", "")),
            " ".join(profile.get("keywords", [])),
            " ".join(profile.get("categories", [])),
        ]
    )


def _sync_products_to_qdrant(products: list[Product]) -> bool:
    client = _get_qdrant_client()
    if client is None or not products:
        return False
    try:
        local = os.getenv("PFA_ENCODER") == "minilm"
        namespace = "minilm-v1" if local else EMBEDDING_MODEL
        fingerprints = {p.id: hashlib.sha256(
            f"{namespace}|{_product_text(p)}|{p.price}".encode()
        ).hexdigest() for p in products}
        if client.collection_exists(QDRANT_COLLECTION):
            existing = client.retrieve(QDRANT_COLLECTION, ids=list(fingerprints),
                                       with_payload=["fingerprint"], with_vectors=False)
            for point in existing:
                if (point.payload or {}).get("fingerprint") == fingerprints.get(point.id):
                    fingerprints.pop(point.id, None)
        if not fingerprints:
            return True
        changed = [p for p in products if p.id in fingerprints]
        docs = [_product_text(p) for p in changed]
        vectors = ([v.tolist() for v in _local_encoder().embed(docs, batch_size=16)]
                   if local else [_embed(doc) for doc in docs])
        if not all(vectors):
            return False
        if not client.collection_exists(QDRANT_COLLECTION):
            client.create_collection(QDRANT_COLLECTION, vectors_config=qdrant_models.VectorParams(
                size=len(vectors[0]), distance=qdrant_models.Distance.COSINE))
        points = [qdrant_models.PointStruct(id=p.id, vector=v, payload={
            "name":p.name, "category":p.category, "price":p.price, "fingerprint":fingerprints[p.id]
        }) for p,v in zip(changed,vectors,strict=True)]
        client.upsert(collection_name=QDRANT_COLLECTION, points=points, wait=True)
        return True
    except Exception as exc:
        logger.warning("Vector sync unavailable: %s", type(exc).__name__)
        return False


def _catalog_query(query: str) -> str:
    aliases = {"montre":"watch","montres":"watch","lunettes":"glasses",
               "casque":"headphones","parfum":"perfume","veste":"jacket",
               "pantalon":"pants","sac":"bag","chaussures":"shoes"}
    return re.sub(r"\w+", lambda m: aliases.get(m[0].lower(),m[0]), query)


def _qdrant_rank_products(products: list[Product], query_text: str, limit: int) -> list[Product]:
    client = _get_qdrant_client()
    if client is None:
        return []
    query_vector = _embed(_catalog_query(query_text))
    if not query_vector or not _sync_products_to_qdrant(products):
        return []

    by_id = {product.id: product for product in products}
    try:
        if hasattr(client, "query_points"):
            result = client.query_points(
                collection_name=QDRANT_COLLECTION,
                query=query_vector,
                query_filter=qdrant_models.Filter(must=[qdrant_models.HasIdCondition(has_id=list(by_id))]),
                limit=limit,
            )
            points = result.points
        else:
            points = client.search(
                collection_name=QDRANT_COLLECTION,
                query_vector=query_vector,
                limit=limit,
            )
        return [by_id[point.id] for point in points if point.id in by_id]
    except Exception:
        return []


def _label_from_value(value: str) -> str:
    return value.replace("_", " ").replace("-", " ").title()


def _normalize_catalog_value(value: str | None) -> str:
    return re.sub(r"\s+", " ", (value or "").strip())


def _catalog_keywords(products: list[Product], category: str | None = None, limit: int = 8) -> list[str]:
    texts = []
    normalized_category = _normalize_catalog_value(category).lower() if category else None
    for product in products:
        if normalized_category and _normalize_catalog_value(product.category).lower() != normalized_category:
            continue
        texts.append(f"{product.name} {product.category} {product.description}")

    stopwords = {
        "with",
        "from",
        "this",
        "that",
        "and",
        "the",
        "for",
        "you",
        "your",
        "product",
        "products",
        "premium",
    }
    counts: dict[str, int] = {}
    for text in texts:
        for token in _tokenize(text):
            if token in stopwords or token.isdigit():
                continue
            counts[token] = counts.get(token, 0) + 1
    return [token for token, _ in sorted(counts.items(), key=lambda item: (-item[1], item[0]))[:limit]]


def _catalog_categories(products: list[Product], category_names: list[str] | None = None) -> dict[str, str]:
    categories: dict[str, str] = {}
    for category in [*(category_names or []), *(product.category for product in products)]:
        normalized = _normalize_catalog_value(category)
        if normalized:
            categories.setdefault(normalized.lower(), normalized)
    return categories


def _category_matches(product: Product, categories: list[str]) -> bool:
    product_category = _normalize_catalog_value(product.category).lower()
    return any(product_category == _normalize_catalog_value(category).lower() for category in categories)


def _budget_distance(product: Product, profile: dict | None) -> float:
    if not profile:
        return 0.0
    min_price = profile.get("min_price")
    max_price = profile.get("max_price")
    if not isinstance(min_price, (int, float)) or not isinstance(max_price, (int, float)):
        return 0.0
    if min_price <= product.price <= max_price:
        return 0.0
    if product.price < min_price:
        return float(min_price - product.price)
    return float(product.price - max_price)


def _keyword_match_count(product: Product, keywords: list[str]) -> int:
    product_tokens = _tokenize(f"{product.name} {product.category} {product.description}")
    count = 0
    for keyword in keywords:
        keyword_tokens = _tokenize(keyword)
        if keyword_tokens and keyword_tokens & product_tokens:
            count += 1
    return count


def _related_products(products: list[Product], profile: dict | None) -> list[Product]:
    if not profile:
        return products

    keywords = profile.get("keywords", [])
    categories = profile.get("categories", [])
    related = []
    for product in products:
        keyword_hits = _keyword_match_count(product, keywords)
        category_token_hits = _keyword_match_count(product, categories)
        in_budget = _budget_distance(product, profile) == 0
        if keyword_hits or category_token_hits or in_budget:
            related.append(product)
    return related or products


def _budget_from_answer(value: str, products: list[Product] | None = None) -> dict[str, float]:
    if value in OUTFIT_BUDGETS:
        # Individual product filters must stay independent of the outfit total.
        return {"min_price": 0, "max_price": 1_000_000_000}

    if value in BUDGET_MAP:
        return BUDGET_MAP[value]

    match = re.fullmatch(r"budget:(\d+(?:\.\d+)?):(\d+(?:\.\d+)?|max)", value)
    if match:
        min_price = float(match.group(1))
        max_price = 1_000_000_000.0 if match.group(2) == "max" else float(match.group(2))
        return {"min_price": min_price, "max_price": max_price}

    if products:
        prices = [product.price for product in products]
        if prices:
            return {"min_price": min(prices), "max_price": max(prices)}

    return BUDGET_MAP["premium"]


def build_quiz_steps(products: list[Product], category_names: list[str] | None = None) -> list[dict]:
    steps = [dict(step) for step in DEFAULT_QUIZ_STEPS]
    category_by_key: dict[str, str] = {}
    for category in [*(category_names or []), *(product.category for product in products)]:
        normalized = _normalize_catalog_value(category)
        if not normalized:
            continue
        category_by_key.setdefault(normalized.lower(), normalized)

    categories = sorted(category_by_key.values(), key=str.casefold)
    if categories:
        interest_options = []
        for category in categories:
            category_products = [
                product
                for product in products
                if _normalize_catalog_value(product.category).lower() == category.lower()
            ]
            examples = ", ".join(product.name for product in category_products[:2])
            interest_options.append(
                {
                    "value": category,
                    "label": category,
                    "hint": examples or f"Explore {category.lower()} products",
                }
            )
        interest_options.append(
            {
                "value": "all",
                "label": "All Categories",
                "hint": "Combine your style across the entire catalog",
            }
        )
        interest_index = next(index for index, step in enumerate(steps) if step["id"] == "interest")
        steps[interest_index] = {**steps[interest_index], "options": interest_options}

    prices = sorted(product.price for product in products if product.price is not None)
    if prices:
        low = min(prices)
        high = max(prices)
        if high > low and len(prices) >= 3:
            low_max = int(prices[len(prices) // 3])
            mid_max = int(prices[(2 * len(prices)) // 3])
            if low_max <= int(low):
                low_max = int(round(low + (high - low) / 3))
            if mid_max <= low_max:
                mid_max = int(round(low + (2 * (high - low)) / 3))
        else:
            low_max = int(round(max(low, high * 0.4)))
            mid_max = int(round(max(low_max + 1, high * 0.75)))

        budget_options = [
            {
                "value": f"budget:0:{low_max}",
                "label": "Accessible",
                "hint": f"Up to ${low_max}",
            },
            {
                "value": f"budget:{low_max}:{mid_max}",
                "label": "Premium",
                "hint": f"${low_max} - ${mid_max}",
            },
            {
                "value": f"budget:{mid_max}:max",
                "label": "Luxury",
                "hint": f"${mid_max}+",
            },
            {
                "value": "budget:0:max",
                "label": "Any Budget",
                "hint": "All price ranges",
            },
        ]
        budget_index = next(index for index, step in enumerate(steps) if step["id"] == "budget")
        steps[budget_index] = {**steps[budget_index], "options": budget_options}

    return steps


def build_style_profile(
    answers: dict[str, str],
    products: list[Product] | None = None,
    category_names: list[str] | None = None,
    resolved_answers: dict[str, dict] | None = None,
    use_gemini: bool = False,
) -> dict:
    products = products or []
    primary_key = (answers.get("aesthetic") or "minimalist").strip().lower()
    secondary_raw = (answers.get("secondary_style") or "").strip().lower()
    secondary_key = (
        secondary_raw
        if secondary_raw and secondary_raw != "none" and secondary_raw != primary_key and secondary_raw in AESTHETIC_MAP
        else None
    )
    styles = [primary_key] + ([secondary_key] if secondary_key else [])
    gender_raw = (answers.get("gender") or "").strip().lower()
    gender = gender_raw if gender_raw in {"homme", "femme"} else None

    if use_gemini:
        client = _get_gemini_client()
        if client is not None:
            choices_str = ""
            for key, details in (resolved_answers or {}).items():
                label = details.get("label", "")
                hint = details.get("hint", "")
                step_title = details.get("step_title", "")
                choices_str += f"- {step_title} ({key}): {label} ({hint})\n"

            if answers.get("outfit_categories") and "outfit_categories" not in (resolved_answers or {}):
                choices_str += f"- Éléments de tenue sélectionnés: {answers['outfit_categories']}\n"

            if not choices_str:
                for k, v in answers.items():
                    if v:
                        choices_str += f"- {k}: {v}\n"

            categories_str = ", ".join(category_names or [])

            prompt = (
                "You are an expert luxury AI style curator for an e-commerce platform.\n"
                "Analyze the user's choices in the style quiz and write a cohesive, tailored style profile that cleanly blends any selected styles (for example Classic + Sporty, Minimalist + Streetwear, etc.).\n\n"
                "User selections:\n"
                f"{choices_str}\n"
                f"Available product categories in our catalog: {categories_str}\n\n"
                "You MUST return a JSON object containing EXACTLY the following keys:\n"
                "1. \"style_name\": A short, elegant name blending their style(s) (e.g., 'Timeless Classic × Athletic Sport', 'Modern Minimalist Technologist'). Max 6 words.\n"
                "2. \"summary\": A polished, personalized 2-sentence editorial description explaining how their combined styles, preferred category, occasion, and priority work together.\n"
                "3. \"keywords\": A list of up to 12 lowercase keywords/search terms (materials, garments, features, styles) representing their combined style.\n"
                "4. \"categories\": A list of up to 4 matching product categories from the available catalog, prioritizing their selected interest category (or blending categories if they chose 'all').\n\n"
                "Do NOT add any Markdown code blocks or explanation outside the JSON object. Output raw JSON only."
            )

            try:
                response = client.models.generate_content(
                    model=GEMINI_MODEL,
                    contents=prompt,
                )
                text = getattr(response, "text", "") or ""
                if "```json" in text:
                    text = text.split("```json")[1].split("```")[0].strip()
                elif "```" in text:
                    text = text.split("```")[1].split("```")[0].strip()
                text = text.strip()

                import json
                data = json.loads(text)

                style_name = str(data.get("style_name", "")).strip()
                summary = str(data.get("summary", "")).strip()
                keywords = [str(k).strip().lower() for k in data.get("keywords", []) if str(k).strip()]
                categories = [str(c).strip() for c in data.get("categories", []) if str(c).strip()]

                budget = _budget_from_answer(answers.get("budget", "premium"), products)

                if style_name and summary:
                    return {
                        "style_name": style_name,
                        "summary": summary,
                        "keywords": keywords[:12],
                        "categories": categories[:4],
                        "min_price": budget["min_price"],
                        "max_price": budget["max_price"],
                        "styles": styles,
                        "gender": gender,
                        "answers": {k: str(v) for k, v in answers.items() if v is not None},
                        "ai_powered": True,
                    }
            except Exception as exc:
                logger.warning("Gemini style profile generation failed: %s. Falling back to rule-based logic.", exc)

    aesthetic = AESTHETIC_MAP.get(primary_key, AESTHETIC_MAP["minimalist"])
    secondary_aesthetic = AESTHETIC_MAP.get(secondary_key) if secondary_key else None
    collection_quiz = bool(answers.get("primary_piece"))
    interest_answer = _normalize_catalog_value(answers.get("interest", "fashion"))
    is_all_categories = interest_answer.lower() == "all"
    interest = INTEREST_MAP.get(interest_answer.lower())
    budget = _budget_from_answer(answers.get("budget", "premium"), products)
    occasion_key = (answers.get("occasion") or "everyday").strip().lower()
    priority_key = (answers.get("priority") or "design").strip().lower()
    priority = PRIORITY_KEYWORDS.get(priority_key, PRIORITY_KEYWORDS["design"])
    occasion_keywords = OCCASION_MAP.get(occasion_key, OCCASION_MAP["everyday"])
    outfit_sections = [
        section.strip().lower()
        for section in (answers.get("outfit_categories") or "").split(",")
        if section.strip().lower() in {"hoodies", "vestes", "pantalons", "accessoires"}
    ]

    catalog_categories = _catalog_categories(products, category_names)
    selected_category = None if is_all_categories else catalog_categories.get(interest_answer.lower())
    if not is_all_categories and selected_category is None and interest is None and interest_answer:
        selected_category = interest_answer

    if collection_quiz:
        categories = []
        interest_keywords = []
        interest_label = "la collection"
    elif is_all_categories:
        combined_cats = list(
            dict.fromkeys(
                [
                    *aesthetic["categories"],
                    *(secondary_aesthetic["categories"] if secondary_aesthetic else []),
                ]
            )
        )
        categories = [catalog_categories.get(c.lower(), c) for c in combined_cats]
        interest_keywords = []
        for cat in categories:
            interest_keywords.extend(_catalog_keywords(products, cat, limit=4))
        interest_label = "Full Collection"
    elif selected_category:
        categories = [selected_category]
        interest_keywords = _catalog_keywords(products, selected_category) or sorted(_tokenize(selected_category))
        interest_label = selected_category
    else:
        interest = interest or INTEREST_MAP["fashion"]
        categories = list(dict.fromkeys(interest["categories"] + (secondary_aesthetic["categories"] if secondary_aesthetic else [])))
        interest_keywords = interest["keywords"]
        interest_label = _label_from_value(interest_answer)

    secondary_keywords = secondary_aesthetic["keywords"] if secondary_aesthetic else []
    if collection_quiz:
        priority = []
        style_keywords = [*aesthetic["keywords"], *occasion_keywords, *outfit_sections]
    else:
        style_keywords = [*outfit_sections, *aesthetic["keywords"]]
    keywords = list(
        dict.fromkeys(
            interest_keywords
            + style_keywords
            + secondary_keywords
            + priority
            + occasion_keywords
            + sorted(_tokenize(selected_category or ""))
            + ([gender] if gender else [])
            + styles
        )
    )

    if secondary_aesthetic:
        style_name = f"{aesthetic['style_name']} × {secondary_aesthetic['style_name']}"
    elif collection_quiz:
        style_name = aesthetic["style_name"]
    else:
        style_name = f"{aesthetic['style_name']} · {interest_label}"

    profile = {
        "style_name": style_name,
        "summary": _fallback_summary(
            answers=answers,
            aesthetic=aesthetic,
            secondary_aesthetic=secondary_aesthetic,
            interest_label=interest_label,
            budget=budget,
            gender=gender,
        ),
        "keywords": keywords[:12],
        "categories": categories[:4],
        "min_price": budget["min_price"],
        "max_price": budget["max_price"],
        "styles": styles,
        "gender": gender,
        "answers": {k: str(v) for k, v in answers.items() if v is not None},
        "ai_powered": False,
    }

    return profile


def _fallback_summary(
    answers: dict[str, str],
    aesthetic: dict,
    secondary_aesthetic: dict | None,
    interest_label: str,
    budget: dict[str, float],
    gender: str | None,
) -> str:
    occasion_labels = {
        "everyday": "le quotidien",
        "work": "le travail",
        "sport": "le sport",
        "evening": "les soirées",
        "travel": "les voyages",
    }
    section_labels = {
        "hoodies": "Haut",
        "vestes": "Veste",
        "pantalons": "Pantalon",
        "accessoires": "Accessoires",
    }
    occasion = occasion_labels.get((answers.get("occasion") or "everyday").lower(), "le quotidien")
    gender_phrase = f" ({gender.title()})" if gender else ""
    outfit_parts = [
        section_labels[s]
        for s in (answers.get("outfit_categories") or "").split(",")
        if s.strip().lower() in section_labels
        for s in [s.strip().lower()]
    ]
    outfit_phrase = f" avec votre formule {' + '.join(outfit_parts)}" if outfit_parts else ""
    if answers.get("primary_piece"):
        return f"Une tenue {aesthetic['style_name']} pour {occasion}{outfit_phrase}."

    budget_phrase = (
        f"jusqu'à ${budget['max_price']:.0f}"
        if budget["min_price"] <= 0 and budget["max_price"] < 1_000_000
        else f"à partir de ${budget['min_price']:.0f}"
        if budget["max_price"] >= 1_000_000 and budget["min_price"] > 0
        else f"entre ${budget['min_price']:.0f} et ${budget['max_price']:.0f}"
        if budget["max_price"] < 1_000_000
        else "tous budgets"
    )
    if secondary_aesthetic:
        return (
            f"Votre profil associe {aesthetic['style_name']} et {secondary_aesthetic['style_name']} "
            f"autour de {interest_label}{gender_phrase}{outfit_phrase}, pensé pour {occasion} ({budget_phrase})."
        )
    return (
        f"Tenue {aesthetic['style_name']} centrée sur {interest_label}{gender_phrase}{outfit_phrase}, "
        f"adaptée pour {occasion} ({budget_phrase})."
    )


def _tokenize(text: str) -> set[str]:
    return {token for token in re.split(r"[^a-z0-9]+", text.lower()) if len(token) > 2}


def _outfit_sections_from_profile(profile: dict | None) -> list[str]:
    if not profile:
        return []
    raw = ((profile.get("answers") or {}).get("outfit_categories") or "")
    valid = {"hoodies", "vestes", "pantalons", "accessoires"}
    return list(dict.fromkeys(s.strip().lower() for s in raw.split(",") if s.strip().lower() in valid))


def rank_outfit(products: list[Product], profile: dict, limit: int) -> list[Product]:
    answers = profile.get("answers") or {}
    primary = answers.get("primary_piece")
    sections = _outfit_sections_from_profile(profile)
    budget = OUTFIT_BUDGETS.get(answers.get("budget"))
    if primary not in sections or not 2 <= len(sections) <= limit or budget is None:
        return []

    sections = [primary, *(section for section in sections if section != primary)]
    gender = profile.get("gender")
    pools = {section: [] for section in sections}
    for item in products:
        section = (item.store_section or "").lower()
        item_gender = (item.store_gender or "").lower()
        if item.stock > 0 and section in pools and (
            gender not in {"homme", "femme"} or item_gender in {gender, "mixte"}
        ):
            score = score_product_for_profile(item, profile)
            pools[section].append((item, score, round(item.price * 100)))

    minimum, maximum, _ = budget
    min_cents = round(minimum * 100)
    max_cents = round(maximum * 100) if maximum != float("inf") else maximum
    best_score = float("-inf")
    best_outfit = []
    for outfit in cartesian_product(*pools.values()):
        if not min_cents <= sum(price for _, _, price in outfit) <= max_cents:
            continue
        score = 2 * outfit[0][1] + sum(score for _, score, _ in outfit[1:])
        if score > best_score:
            best_score = score
            best_outfit = [item for item, _, _ in outfit]
    return best_outfit


def score_product_for_profile(product: Product, profile: dict | None) -> float:
    if not profile:
        return score_recommendation(product)

    score = float(product.rating)
    categories = profile.get("categories", [])
    has_selected_categories = bool(categories)

    if product.featured:
        score += 0.8
    if product.stock > 0:
        score += 1.0
    else:
        score -= 4.0

    product_gender = (getattr(product, "store_gender", None) or "").lower()
    product_section = (getattr(product, "store_section", None) or "").lower()
    product_text = f"{product.name} {product.description} {product.category} {product_gender} {product_section}".lower()
    product_tokens = _tokenize(product_text)

    if has_selected_categories:
        if _category_matches(product, categories):
            score += 8.0
        else:
            score -= 4.0

    outfit_sections = _outfit_sections_from_profile(profile)
    if outfit_sections:
        if product_section in outfit_sections:
            score += 7.5
        elif product_section:
            score -= 2.5

    profile_gender = (profile.get("gender") or "").lower()
    if profile_gender in {"homme", "femme"}:
        if product_gender == profile_gender:
            score += 3.0
        elif product_gender == "mixte":
            score += 0.8
        elif product_gender in {"homme", "femme"}:
            score -= 6.0

    for keyword in profile.get("keywords", []):
        keyword_lower = keyword.lower()
        if keyword_lower in product_text:
            score += 0.75
        elif keyword_lower in product_tokens:
            score += 0.5
        elif _tokenize(keyword) & product_tokens:
            score += 0.35

    min_price = profile.get("min_price")
    max_price = profile.get("max_price")
    if isinstance(min_price, (int, float)) and isinstance(max_price, (int, float)):
        if min_price <= product.price <= max_price:
            score += 3.0
        elif product.price < min_price:
            score -= min(2.0, (min_price - product.price) / max(min_price, 1) * 1.5)
        elif product.price > max_price:
            overage = product.price - max_price
            range_size = max(max_price - min_price, 1)
            score -= min(3.5, 0.75 + overage / range_size)

    return score


def score_recommendation(product: Product) -> float:
    stock_boost = 0.35 if product.stock > 0 else -1.0
    featured_boost = 0.35 if product.featured else 0
    return product.rating + stock_boost + featured_boost


def rank_products(
    products: list[Product],
    profile: dict | None,
    limit: int = 8,
    strict: bool = False,
) -> list[Product]:
    available_products = [product for product in products if product.stock > 0] or products

    if not profile:
        scored = sorted(
            available_products,
            key=lambda product: (score_recommendation(product), float(product.rating)),
            reverse=True,
        )
        return scored[:limit]

    if strict:
        if (profile.get("answers") or {}).get("primary_piece"):
            return rank_outfit(products, profile, limit)

        pool = list(available_products)
        profile_gender = (profile.get("gender") or "").lower()
        if profile_gender in {"homme", "femme"}:
            opposite = "femme" if profile_gender == "homme" else "homme"
            gender_filtered = [
                p for p in pool if (getattr(p, "store_gender", None) or "").lower() != opposite
            ]
            if gender_filtered:
                pool = gender_filtered

        outfit_sections = _outfit_sections_from_profile(profile)
        categories = profile.get("categories", [])
        if outfit_sections:
            # When assembling an outfit, prioritize chosen category + outfit sections across Fashion/Sports
            section_pool = [
                p
                for p in pool
                if (getattr(p, "store_section", None) or "").lower() in outfit_sections
                or (categories and _category_matches(p, categories))
            ]
            if section_pool:
                pool = section_pool
        elif categories:
            cat_filtered = [p for p in pool if _category_matches(p, categories)]
            if cat_filtered:
                pool = cat_filtered

        min_price = profile.get("min_price")
        max_price = profile.get("max_price")
        if isinstance(min_price, (int, float)) and isinstance(max_price, (int, float)) and not outfit_sections:
            budget_filtered = [p for p in pool if min_price <= p.price <= max_price]
            if budget_filtered:
                pool = budget_filtered

        scored_strict = sorted(
            pool,
            key=lambda product: (
                score_product_for_profile(product, profile),
                -_budget_distance(product, profile),
                float(product.rating),
            ),
            reverse=True,
        )

        if outfit_sections:
            # Pick the best matching item per requested outfit section first, then fill with top matches
            picked: list[Product] = []
            picked_ids: set[int] = set()
            for section in outfit_sections:
                match = next(
                    (
                        p
                        for p in scored_strict
                        if p.id not in picked_ids
                        and (getattr(p, "store_section", None) or "").lower() == section
                    ),
                    None,
                )
                if match:
                    picked.append(match)
                    picked_ids.add(match.id)
            for p in scored_strict:
                if p.id not in picked_ids:
                    picked.append(p)
                    picked_ids.add(p.id)
            return picked[:limit]

        return scored_strict[:limit]

    scored = sorted(
        available_products,
        key=lambda product: (
            score_product_for_profile(product, profile),
            -_budget_distance(product, profile),
            float(product.rating),
        ),
        reverse=True,
    )

    categories = profile.get("categories", [])
    category_matches = [product for product in scored if _category_matches(product, categories)]
    non_category_matches = [product for product in scored if not _category_matches(product, categories)]

    if category_matches:
        return (category_matches + _related_products(non_category_matches, profile))[:limit]

    related = _related_products(scored, profile)
    return related[:limit]


def score_search_match(
    product: Product,
    query: str,
    profile: dict | None,
    expanded_terms: list[str] | None = None,
) -> float:
    q_trimmed = query.strip()
    if not q_trimmed and not profile:
        return 0.0

    score = 0.0
    product_text = f"{product.name} {product.description}".lower()

    if q_trimmed:
        query_tokens = set(_tokenize(q_trimmed)) | set(_tokenize(_catalog_query(q_trimmed)))
        query_match = False
        for token in query_tokens:
            if token in product_text:
                score += 1.0
                query_match = True
            if token in product.name.lower():
                score += 0.5
        
        # If query is provided but product does not match any query token, it's not a match
        if not query_match:
            return 0.0

    boost = 0.0
    profile_terms = []
    if profile:
        profile_terms = [*profile.get("keywords", []), *profile.get("categories", [])]

    for term in [*(expanded_terms or []), *profile_terms]:
        term_tokens = _tokenize(term)
        for token in term_tokens:
            if token in product_text:
                boost += 0.15
            if token in product.name.lower():
                boost += 0.05

    if profile:
        boost += score_product_for_profile(product, profile) * 0.1

    if not q_trimmed:
        return boost

    return score + boost


def intelligent_search(products: list[Product], query: str, profile: dict | None, limit: int = 20) -> list[Product]:
    products = [product for product in products if product.stock > 0] or products
    if not query.strip() and not profile:
        return products[:limit]

    if profile:
        profile = dict(profile)
        profile["categories"] = []

    semantic_query = query.strip() if query.strip() else _profile_text(profile)
    vector_matches = _qdrant_rank_products(products, semantic_query, limit)
    if vector_matches:
        ranked = sorted(
            vector_matches,
            key=lambda product: score_search_match(product, query, profile),
            reverse=True,
        )
        if query.strip():
            ranked = [p for p in ranked if score_search_match(p, query, profile) > 0]
        if ranked:
            return ranked[:limit]

    expanded_terms: list[str] = []
    ranked = sorted(
        products,
        key=lambda product: score_search_match(product, query, profile, expanded_terms),
        reverse=True,
    )
    filtered = [
        product
        for product in ranked
        if score_search_match(product, query, profile, expanded_terms) > 0
    ]
    if filtered:
        return filtered[:limit]
    if query.strip():
        needle = query.lower()
        fallback = [
            product
            for product in products
            if needle in product.name.lower() or needle in product.description.lower()
        ]
        return fallback[:limit]
    return rank_products(products, profile, limit)


def generate_chatbot_reply(message: str, products: list[Product], profile: dict | None = None) -> dict:
    client = _get_gemini_client()
    catalog = "\n".join(
        f"- {product.name} (id: {product.id}, {product.category}, ${product.price:.0f}): {product.description}"
        for product in products[:20]
    )
    profile_hint = _profile_text(profile)

    if client is not None:
        try:
            response = client.models.generate_content(
                model=GEMINI_MODEL,
                contents=(
                    "You are an ecommerce shopping assistant. "
                    "Answer in English only, recommend only products from this catalog, "
                    "and keep the answer concise.\n"
                    "Whenever you recommend a product, you MUST append its ID at the end of the text in the format [Product: <id>]. "
                    "For example, if you recommend product 'Luna Bangle Watch' which has ID 5, add '[Product: 5]' to your text. "
                    "Make sure to include these product tags for all recommended products so we can show their images.\n\n"
                    f"Style profile: {profile_hint}\n"
                    f"Catalog:\n{catalog}\n\n"
                    f"Customer: {message.strip()}"
                ),
            )
            text = getattr(response, "text", "") or ""
            if text.strip():
                product_ids = [int(x) for x in re.findall(r"\[Product:\s*(\d+)\]", text)]
                unique_ids = list(dict.fromkeys(product_ids))
                product_map = {p.id: p for p in products}
                recommended_products = [product_map[pid] for pid in unique_ids if pid in product_map]
                
                clean_reply = re.sub(r"\[Product:\s*\d+\]", "", text).strip()
                if not clean_reply:
                    clean_reply = text.strip()
                    
                return {
                    "reply": clean_reply,
                    "ai_powered": True,
                    "provider": "gemini",
                    "products": recommended_products,
                }
        except Exception as exc:
            logger.warning("Gemini chatbot request failed: %s", exc)
 
    matches = intelligent_search(products, message, profile, 3)
    if matches:
        return {
            "reply": "I recommend these products from our catalog:",
            "ai_powered": False,
            "provider": "local-fallback",
            "products": matches[:3],
        }
    return {
        "reply": "I couldn't find a matching product, but I can help you refine your search.",
        "ai_powered": False,
        "provider": "local-fallback",
        "products": [],
    }
