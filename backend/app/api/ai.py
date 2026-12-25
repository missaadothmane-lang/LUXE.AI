import json
import os
from typing import Literal
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.ai_schemas import (
    AdminQuizSettings,
    AdminQuizSettingsResponse,
    AiRecommendationRequest,
    AiSearchRequest,
    ChatbotRequest,
    ChatbotResponse,
    StyleProfile,
    StyleQuizAnswers,
    StyleQuizConfigResponse,
    StyleQuizResponse,
)
from app.api.auth import get_admin_user
from app.api.pfa import optional_member, remember
from app.db.base import get_db
from app.db.schemas import ProductOut
from app.models.category import Category
from app.models.product import Product
from app.models.setting import AppSetting
from app.models.user import User
from app.models.search_log import SearchLog
from app.services.ai_service import (
    build_collection_quiz_steps,
    build_quiz_steps,
    build_style_profile,
    generate_chatbot_reply,
    intelligent_search,
    rank_products,
)
from app.services.visual_search import IMAGE_ERRORS, MAX_PHOTO_BYTES, decode_photo, search_by_photo

router = APIRouter(prefix="/api/ai", tags=["ai"])


class VisualSearchResults(BaseModel):
    matches: list[ProductOut]
    alternative: ProductOut | None


@router.post("/visual-search", response_model=list[ProductOut] | VisualSearchResults)
def visual_search(
    photo: UploadFile = File(...),
    section: Literal["hoodies", "vestes", "pantalons", "accessoires"] = Form(...),
    max_price: float | None = Form(default=None, ge=0, le=1_000_000),
    include_alternative: bool = False,
    db: Session = Depends(get_db),
):
    data = photo.file.read(MAX_PHOTO_BYTES + 1)
    if len(data) > MAX_PHOTO_BYTES:
        raise HTTPException(status_code=413, detail="Choisissez une photo de 4 Mo maximum.")
    try:
        image = decode_photo(data)
    except IMAGE_ERRORS as exc:
        raise HTTPException(
            status_code=422,
            detail="Choisissez une photo JPG, PNG, WebP ou AVIF valide de 16 mégapixels maximum.",
        ) from exc

    candidates = db.query(Product).filter(
        Product.stock > 0,
        Product.store_section == section,
        Product.category.notin_(("Beauty", "Parfums", "Soins")),
    )
    if max_price is not None:
        candidates = candidates.filter(Product.price <= max_price)
    products = candidates.all()
    result = search_by_photo(image, products)
    if result is None:
        raise HTTPException(status_code=503, detail="Les photos du catalogue sont temporairement indisponibles.")
    matches, alternative = result
    return {"matches": matches, "alternative": alternative} if include_alternative else matches


@router.post("/style-quiz", response_model=StyleQuizResponse)
def analyze_style_quiz(payload: StyleQuizAnswers, db: Session = Depends(get_db), member=Depends(optional_member)):
    products = db.query(Product).all()
    categories = db.query(Category).order_by(Category.name.asc()).all()

    # Check if custom config exists
    config_setting = db.query(AppSetting).filter(AppSetting.key == "style_quiz_config").first()
    steps = None
    if config_setting:
        try:
            steps = json.loads(config_setting.value)
        except Exception:
            pass

    if not steps:
        steps = build_quiz_steps(products, [c.name for c in categories])

    if payload.primary_piece is not None:
        steps = build_collection_quiz_steps()
        allowed = {step["id"]: {option["value"] for option in step["options"]} for step in steps}
        complements = (payload.outfit_categories or "").split(",")
        if (
            any(getattr(payload, key) not in options for key, options in allowed.items() if key != "outfit_categories")
            or not set(complements) <= allowed["outfit_categories"]
            or payload.primary_piece in complements
            or len(set(complements)) != len(complements)
        ):
            raise HTTPException(status_code=422, detail="Vérifiez les réponses du quiz et choisissez au moins un rayon complémentaire.")

    use_gemini_setting = db.query(AppSetting).filter(AppSetting.key == "style_quiz_use_gemini").first()
    use_gemini = use_gemini_setting.value.lower() == "true" if use_gemini_setting else False

    # Resolve labels and hints for choices
    resolved_answers = {}
    for step in steps:
        step_id = step.get("id")
        ans_val = getattr(payload, step_id, None) if step_id else None
        if step_id and ans_val:
            if step_id == "outfit_categories":
                selected_values = [value.strip() for value in ans_val.split(",") if value.strip()]
                selected_options = [
                    option
                    for option in step.get("options", [])
                    if option.get("value") in selected_values
                ]
                resolved_answers[step_id] = {
                    "value": ans_val,
                    "label": ", ".join(option.get("label", "") for option in selected_options),
                    "hint": ", ".join(option.get("hint", "") for option in selected_options),
                    "step_title": step.get("title", ""),
                }
                continue
            option = next((opt for opt in step.get("options", []) if opt.get("value") == ans_val), None)
            if option:
                resolved_answers[step_id] = {
                    "value": ans_val,
                    "label": option.get("label", ""),
                    "hint": option.get("hint", ""),
                    "step_title": step.get("title", "")
                }
            else:
                resolved_answers[step_id] = {
                    "value": ans_val,
                    "label": ans_val,
                    "hint": "",
                    "step_title": step.get("title", "")
                }

    answers = payload.model_dump()
    if payload.primary_piece is not None:
        answers["outfit_categories"] = ",".join([payload.primary_piece, *complements])
    profile_data = build_style_profile(
        answers,
        products,
        [category.name for category in categories],
        resolved_answers=resolved_answers,
        use_gemini=use_gemini
    )
    result = StyleQuizResponse(profile=StyleProfile(**profile_data))
    remember(db, member, profile=result.profile.model_dump(mode="json"))
    return result


@router.get("/style-quiz", response_model=StyleQuizConfigResponse)
def style_quiz_config(db: Session = Depends(get_db), collection: bool = False):
    if collection:
        return StyleQuizConfigResponse(steps=build_collection_quiz_steps())

    config_setting = db.query(AppSetting).filter(AppSetting.key == "style_quiz_config").first()
    if config_setting:
        try:
            steps = json.loads(config_setting.value)
            if steps:
                return StyleQuizConfigResponse(steps=steps)
        except Exception:
            pass

    products = db.query(Product).all()
    categories = db.query(Category).order_by(Category.name.asc()).all()
    return StyleQuizConfigResponse(
        steps=build_quiz_steps(products, [category.name for category in categories])
    )


@router.get("/admin/settings/quiz", response_model=AdminQuizSettingsResponse)
def read_admin_quiz_settings(
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    config_setting = db.query(AppSetting).filter(AppSetting.key == "style_quiz_config").first()
    steps = None
    if config_setting:
        try:
            steps = json.loads(config_setting.value)
        except Exception:
            pass

    if not steps:
        products = db.query(Product).all()
        categories = db.query(Category).order_by(Category.name.asc()).all()
        steps = build_quiz_steps(products, [c.name for c in categories])

    use_gemini_setting = db.query(AppSetting).filter(AppSetting.key == "style_quiz_use_gemini").first()
    use_gemini = use_gemini_setting.value.lower() == "true" if use_gemini_setting else False

    has_gemini_key = bool(os.getenv("GEMINI_API_KEY", "").strip())

    return AdminQuizSettingsResponse(
        steps=steps,
        use_gemini=use_gemini,
        has_gemini_key=has_gemini_key
    )


@router.put("/admin/settings/quiz", response_model=AdminQuizSettings)
def update_admin_quiz_settings(
    payload: AdminQuizSettings,
    db: Session = Depends(get_db),
    _: User = Depends(get_admin_user),
):
    steps_json = json.dumps([step.model_dump() for step in payload.steps])

    config_setting = db.query(AppSetting).filter(AppSetting.key == "style_quiz_config").first()
    if config_setting:
        config_setting.value = steps_json
    else:
        db.add(AppSetting(key="style_quiz_config", value=steps_json))

    use_gemini_setting = db.query(AppSetting).filter(AppSetting.key == "style_quiz_use_gemini").first()
    if use_gemini_setting:
        use_gemini_setting.value = str(payload.use_gemini).lower()
    else:
        db.add(AppSetting(key="style_quiz_use_gemini", value=str(payload.use_gemini).lower()))

    db.commit()
    return payload


@router.post("/recommendations", response_model=list[ProductOut])
def ai_recommendations(payload: AiRecommendationRequest, db: Session = Depends(get_db), member=Depends(optional_member)):
    products = db.query(Product).all()
    profile = payload.profile.model_dump() if payload.profile else None
    result = rank_products(products, profile, payload.limit, strict=payload.strict)
    remember(db, member, products=result)
    return result


@router.get("/recommendations", response_model=list[ProductOut])
def ai_recommendations_get(
    limit: int = Query(default=8, ge=1, le=24),
    db: Session = Depends(get_db),
):
    products = db.query(Product).all()
    return rank_products(products, None, limit)


@router.post("/search", response_model=list[ProductOut])
def ai_search(payload: AiSearchRequest, db: Session = Depends(get_db)):
    if payload.q.strip():
        db.add(SearchLog(query=payload.q.strip()))
        db.commit()
    products = db.query(Product).all()
    profile = payload.profile.model_dump() if payload.profile else None
    return intelligent_search(products, payload.q, profile)


@router.get("/search", response_model=list[ProductOut])
def ai_search_get(
    q: str = "",
    db: Session = Depends(get_db),
):
    if q.strip():
        db.add(SearchLog(query=q.strip()))
        db.commit()
    products = db.query(Product).all()
    return intelligent_search(products, q, None)


@router.post("/chat", response_model=ChatbotResponse)
def ai_chat(payload: ChatbotRequest, db: Session = Depends(get_db), member=Depends(optional_member), save_history: bool = False):
    products = db.query(Product).all()
    profile = payload.profile.model_dump() if payload.profile else None
    result = generate_chatbot_reply(payload.message, products, profile)
    if save_history:
        remember(db, member, exchange=(payload.message,result["reply"]))
    return result
