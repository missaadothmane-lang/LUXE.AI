from pydantic import BaseModel, Field
from app.db.schemas import ProductOut


class StyleQuizAnswers(BaseModel):
    aesthetic: str = Field(..., description="minimalist | bold | classic | creative")
    interest: str = Field(..., description="Product category or interest selected from the dynamic quiz")
    budget: str = Field(..., description="Budget key selected from the dynamic quiz")
    occasion: str = Field(..., description="everyday | work | evening | travel")
    priority: str = Field(..., description="quality | design | innovation | comfort")


class StyleProfile(BaseModel):
    style_name: str
    summary: str
    keywords: list[str]
    categories: list[str]
    min_price: float
    max_price: float
    ai_powered: bool = False


class StyleQuizResponse(BaseModel):
    profile: StyleProfile


class StyleQuizOption(BaseModel):
    value: str
    label: str
    hint: str


class StyleQuizStep(BaseModel):
    id: str
    title: str
    options: list[StyleQuizOption]


class StyleQuizConfigResponse(BaseModel):
    steps: list[StyleQuizStep]


class AdminQuizSettings(BaseModel):
    steps: list[StyleQuizStep]
    use_gemini: bool = False


class AdminQuizSettingsResponse(AdminQuizSettings):
    has_gemini_key: bool


class AiSearchRequest(BaseModel):
    q: str = ""
    profile: StyleProfile | None = None


class AiRecommendationRequest(BaseModel):
    profile: StyleProfile | None = None
    limit: int = Field(default=8, ge=1, le=24)


class ChatbotRequest(BaseModel):
    message: str = Field(..., min_length=1)
    profile: StyleProfile | None = None


class ChatbotResponse(BaseModel):
    reply: str
    ai_powered: bool = False
    provider: str = "local-fallback"
    products: list[ProductOut] = []
