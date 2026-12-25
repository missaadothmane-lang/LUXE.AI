import os
import re
import ssl
import logging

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
        "keywords": ["clean", "sleek", "titanium", "studio", "minimal", "pro"],
        "categories": ["Electronics", "Fashion"],
        "style_name": "Modern Minimalist",
    },
    "bold": {
        "keywords": ["statement", "essence", "aero", "alloy", "bold", "luxury"],
        "categories": ["Fashion", "Beauty"],
        "style_name": "Bold Expressionist",
    },
    "classic": {
        "keywords": ["merino", "wool", "watch", "timeless", "heritage", "overcoat"],
        "categories": ["Fashion", "Electronics"],
        "style_name": "Timeless Classic",
    },
    "creative": {
        "keywords": ["keyboard", "studio", "innovation", "design", "creative", "tech"],
        "categories": ["Electronics", "Home"],
        "style_name": "Creative Innovator",
    },
}

INTEREST_MAP = {
    "tech": {"categories": ["Electronics"], "keywords": ["watch", "headphone", "keyboard", "anc", "tech"]},
    "fashion": {"categories": ["Fashion"], "keywords": ["coat", "watch", "glasses", "wool", "style"]},
    "beauty": {"categories": ["Beauty"], "keywords": ["fragrance", "perfume", "essence", "scent"]},
    "home": {"categories": ["Home"], "keywords": ["living", "home", "comfort", "modern"]},
    "sports": {"categories": ["Sports"], "keywords": ["performance", "active", "sport", "gear"]},
}

BUDGET_MAP = {
    "accessible": {"min_price": 0, "max_price": 300},
    "premium": {"min_price": 200, "max_price": 800},
    "luxury": {"min_price": 500, "max_price": 5000},
}

PRIORITY_KEYWORDS = {
    "quality": ["titanium", "merino", "pro", "premium", "series"],
    "design": ["aero", "luna", "essence", "frame", "sleek"],
    "innovation": ["anc", "keyboard", "alloy", "studio", "tech"],
    "comfort": ["wool", "overcoat", "soft", "comfort", "wear"],
}

DEFAULT_QUIZ_STEPS = [
    {
        "id": "aesthetic",
        "title": "Which aesthetic feels most like you?",
        "options": [
            {"value": "minimalist", "label": "Minimalist", "hint": "Clean lines, quiet luxury"},
            {"value": "bold", "label": "Bold", "hint": "Statement pieces, rich contrasts"},
            {"value": "classic", "label": "Classic", "hint": "Timeless tailoring and heritage"},
            {"value": "creative", "label": "Creative", "hint": "Design-forward and expressive"},
        ],
    },
    {
        "id": "interest",
        "title": "What do you shop for most?",
        "options": [
            {"value": "tech", "label": "Tech", "hint": "Watches, audio, accessories"},
            {"value": "fashion", "label": "Fashion", "hint": "Apparel and signature looks"},
            {"value": "beauty", "label": "Beauty", "hint": "Fragrance and refinement"},
            {"value": "home", "label": "Home", "hint": "Modern living essentials"},
            {"value": "sports", "label": "Sports", "hint": "Performance and activewear"},
        ],
    },
    {
        "id": "budget",
        "title": "What is your preferred budget range?",
        "options": [
            {"value": "accessible", "label": "Accessible", "hint": "Under $300"},
            {"value": "premium", "label": "Premium", "hint": "$200 - $800"},
            {"value": "luxury", "label": "Luxury", "hint": "$500+"},
        ],
    },
    {
        "id": "occasion",
        "title": "When do you usually shop?",
        "options": [
            {"value": "everyday", "label": "Everyday", "hint": "Daily essentials"},
            {"value": "work", "label": "Work", "hint": "Professional polish"},
            {"value": "evening", "label": "Evening", "hint": "Occasions and nights out"},
            {"value": "travel", "label": "Travel", "hint": "Portable, versatile pieces"},
        ],
    },
    {
        "id": "priority",
        "title": "What matters most when you buy?",
        "options": [
            {"value": "quality", "label": "Quality", "hint": "Materials and craftsmanship"},
            {"value": "design", "label": "Design", "hint": "Visual identity and form"},
            {"value": "innovation", "label": "Innovation", "hint": "Technology and novelty"},
            {"value": "comfort", "label": "Comfort", "hint": "Wearability and ease"},
        ],
    },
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


def _embed(text: str) -> list[float] | None:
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
            _qdrant_client = QdrantClient(url=url, api_key=api_key) if url else QdrantClient(":memory:")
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
    return f"{product.name}. {product.description}. {extra}".strip()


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


def _ensure_qdrant_collection(vector_size: int) -> bool:
    client = _get_qdrant_client()
    if client is None or qdrant_models is None:
        return False
    try:
        client.get_collection(QDRANT_COLLECTION)
        return True
    except Exception:
        try:
            client.recreate_collection(
                collection_name=QDRANT_COLLECTION,
                vectors_config=qdrant_models.VectorParams(
                    size=vector_size,
                    distance=qdrant_models.Distance.COSINE,
                ),
            )
            return True
        except Exception:
            return False


def _sync_products_to_qdrant(products: list[Product]) -> bool:
    client = _get_qdrant_client()
    if client is None or qdrant_models is None or not products:
        return False

    points = []
    vector_size = 0
    for product in products:
        vector = _embed(_product_text(product))
        if not vector:
            return False
        vector_size = len(vector)
        points.append(
            qdrant_models.PointStruct(
                id=int(product.id),
                vector=vector,
                payload={
                    "name": product.name,
                    "category": product.category,
                    "price": product.price,
                },
            )
        )

    if not _ensure_qdrant_collection(vector_size):
        return False

    try:
        client.upsert(collection_name=QDRANT_COLLECTION, points=points)
        return True
    except Exception:
        return False


def _qdrant_rank_products(products: list[Product], query_text: str, limit: int) -> list[Product]:
    client = _get_qdrant_client()
    if client is None:
        return []
    query_vector = _embed(query_text)
    if not query_vector or not _sync_products_to_qdrant(products):
        return []

    by_id = {product.id: product for product in products}
    try:
        if hasattr(client, "query_points"):
            result = client.query_points(
                collection_name=QDRANT_COLLECTION,
                query=query_vector,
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
        steps[1] = {**steps[1], "options": interest_options}

    prices = sorted(product.price for product in products if product.price is not None)
    if prices:
        low = min(prices)
        high = max(prices)
        midpoint = prices[len(prices) // 2]
        budget_options = [
            {
                "value": f"budget:0:{int(midpoint)}",
                "label": "Accessible",
                "hint": f"Up to ${midpoint:.0f}",
            },
            {
                "value": f"budget:{int(max(0, midpoint * 0.6))}:{int(high)}",
                "label": "Premium",
                "hint": f"${max(0, midpoint * 0.6):.0f} - ${high:.0f}",
            },
            {
                "value": f"budget:{int(max(low, high * 0.65))}:max",
                "label": "Luxury",
                "hint": f"${max(low, high * 0.65):.0f}+",
            },
        ]
        steps[2] = {**steps[2], "options": budget_options}

    return steps


def build_style_profile(
    answers: dict[str, str],
    products: list[Product] | None = None,
    category_names: list[str] | None = None,
    resolved_answers: dict[str, dict] | None = None,
    use_gemini: bool = False,
) -> dict:
    products = products or []

    if use_gemini:
        client = _get_gemini_client()
        if client is not None:
            choices_str = ""
            for key, details in (resolved_answers or {}).items():
                label = details.get("label", "")
                hint = details.get("hint", "")
                step_title = details.get("step_title", "")
                choices_str += f"- {step_title} ({key}): {label} ({hint})\n"

            if not choices_str:
                for k, v in answers.items():
                    choices_str += f"- {k}: {v}\n"

            categories_str = ", ".join(category_names or [])

            prompt = (
                "You are an expert luxury AI style curator for an e-commerce platform.\n"
                "Analyze the user's choices in the style quiz and generate a highly personalized style profile.\n\n"
                "User selections:\n"
                f"{choices_str}\n"
                f"Available product categories in our catalog: {categories_str}\n\n"
                "You MUST return a JSON object containing EXACTLY the following keys:\n"
                "1. \"style_name\": A short, elegant and unique name for their style profile (e.g., 'Modern Minimalist Technologist', 'Timeless Classic Fashionista', or 'Bohemian Creative Explorer'). Max 4 words.\n"
                "2. \"summary\": A sophisticated, personalized 2-sentence description of their style, explaining how their selected aesthetic and shopping priorities fit their lifestyle.\n"
                "3. \"keywords\": A list of up to 12 lowercase keywords/search terms (like product materials, features, or design styles) representing their style (e.g., ['clean', 'wireless', 'merino', 'titanium', 'sleek', 'leather']). These will be used to search for products.\n"
                "4. \"categories\": A list of up to 4 matching product categories from the available catalog, prioritizing their selected interest category.\n\n"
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
                        "answers": answers,
                        "ai_powered": True,
                    }
            except Exception as exc:
                logger.warning("Gemini style profile generation failed: %s. Falling back to rule-based logic.", exc)

    aesthetic = AESTHETIC_MAP.get(answers.get("aesthetic", "minimalist"), AESTHETIC_MAP["minimalist"])
    interest_answer = _normalize_catalog_value(answers.get("interest", "fashion"))
    interest = INTEREST_MAP.get(interest_answer.lower())
    budget = _budget_from_answer(answers.get("budget", "premium"), products)
    priority = PRIORITY_KEYWORDS.get(answers.get("priority", "design"), PRIORITY_KEYWORDS["design"])

    catalog_categories = _catalog_categories(products, category_names)
    selected_category = catalog_categories.get(interest_answer.lower())
    if selected_category is None and interest is None and interest_answer:
        selected_category = interest_answer
    if selected_category:
        interest_categories = [selected_category]
        interest_keywords = _catalog_keywords(products, selected_category) or sorted(_tokenize(selected_category))
    else:
        interest = interest or INTEREST_MAP["fashion"]
        interest_categories = interest["categories"]
        interest_keywords = interest["keywords"]

    if selected_category:
        categories = interest_categories
    else:
        categories = list(dict.fromkeys(interest_categories + aesthetic["categories"]))
    keywords = list(
        dict.fromkeys(
            interest_keywords
            + priority
            + aesthetic["keywords"]
            + sorted(_tokenize(selected_category or ""))
            + [interest_answer, answers.get("occasion", "everyday"), answers.get("aesthetic", "")]
        )
    )

    profile = {
        "style_name": f"{aesthetic['style_name']} {selected_category or _label_from_value(interest_answer)}",
        "summary": _fallback_summary(answers, aesthetic["style_name"]),
        "keywords": keywords[:12],
        "categories": categories[:4],
        "min_price": budget["min_price"],
        "max_price": budget["max_price"],
        "answers": answers,
        "ai_powered": False,
    }

    return profile


def _fallback_summary(answers: dict[str, str], style_name: str) -> str:
    aesthetic = answers.get("aesthetic", "refined")
    interest = answers.get("interest", "curated")
    occasion = answers.get("occasion", "daily life")
    priority = answers.get("priority", "design")
    return (
        f"Your {style_name} profile favors {interest} pieces with a {aesthetic} edge, "
        f"ideal for {occasion} moments where {priority} matters most."
    )


def _tokenize(text: str) -> set[str]:
    return {token for token in re.split(r"[^a-z0-9]+", text.lower()) if len(token) > 2}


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

    product_text = f"{product.name} {product.description} {product.category}".lower()
    product_tokens = _tokenize(product_text)

    if has_selected_categories:
        if _category_matches(product, categories):
            score += 8.0
        else:
            score -= 4.0

    for keyword in profile.get("keywords", []):
        keyword_lower = keyword.lower()
        if keyword_lower in product_text:
            score += 0.7
        elif keyword_lower in product_tokens:
            score += 0.45
        elif _tokenize(keyword) & product_tokens:
            score += 0.35

    min_price = profile.get("min_price")
    max_price = profile.get("max_price")
    if isinstance(min_price, (int, float)) and isinstance(max_price, (int, float)):
        if min_price <= product.price <= max_price:
            score += 2.0
        elif product.price < min_price:
            score += 0.25
        elif product.price > max_price:
            overage = product.price - max_price
            range_size = max(max_price - min_price, 1)
            score -= min(2.5, 0.5 + overage / range_size)

    return score


def score_recommendation(product: Product) -> float:
    stock_boost = 0.35 if product.stock > 0 else -1.0
    featured_boost = 0.35 if product.featured else 0
    return product.rating + stock_boost + featured_boost


def rank_products(products: list[Product], profile: dict | None, limit: int = 8) -> list[Product]:
    available_products = [product for product in products if product.stock > 0] or products
    scored = sorted(
        available_products,
        key=lambda product: (
            score_product_for_profile(product, profile),
            -_budget_distance(product, profile),
            float(product.rating),
        ),
        reverse=True,
    )

    if not profile:
        return scored[:limit]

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
        query_tokens = _tokenize(q_trimmed)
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
