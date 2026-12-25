import json
import os
from fastapi import APIRouter, Depends, Query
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
from app.db.base import get_db
from app.db.schemas import ProductOut
from app.models.category import Category
from app.models.product import Product
from app.models.setting import AppSetting
from app.models.user import User
from app.models.search_log import SearchLog
from app.services.ai_service import (
    build_quiz_steps,
    build_style_profile,
    generate_chatbot_reply,
    intelligent_search,
    rank_products,
)

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.post("/style-quiz", response_model=StyleQuizResponse)
def analyze_style_quiz(payload: StyleQuizAnswers, db: Session = Depends(get_db)):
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

    use_gemini_setting = db.query(AppSetting).filter(AppSetting.key == "style_quiz_use_gemini").first()
    use_gemini = use_gemini_setting.value.lower() == "true" if use_gemini_setting else False

    # Resolve labels and hints for choices
    resolved_answers = {}
    for step in steps:
        step_id = step.get("id")
        ans_val = getattr(payload, step_id, None) if step_id else None
        if step_id and ans_val:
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

    profile_data = build_style_profile(
        payload.model_dump(),
        products,
        [category.name for category in categories],
        resolved_answers=resolved_answers,
        use_gemini=use_gemini
    )
    return StyleQuizResponse(profile=StyleProfile(**profile_data))


@router.get("/style-quiz", response_model=StyleQuizConfigResponse)
def style_quiz_config(db: Session = Depends(get_db)):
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
def ai_recommendations(payload: AiRecommendationRequest, db: Session = Depends(get_db)):
    products = db.query(Product).all()
    profile = payload.profile.model_dump() if payload.profile else None
    return rank_products(products, profile, payload.limit)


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
def ai_chat(payload: ChatbotRequest, db: Session = Depends(get_db)):
    products = db.query(Product).all()
    profile = payload.profile.model_dump() if payload.profile else None
    return generate_chatbot_reply(payload.message, products, profile)
