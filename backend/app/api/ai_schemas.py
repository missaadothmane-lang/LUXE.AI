from pydantic import BaseModel, Field
from app.db.schemas import ProductOut


class StyleQuizAnswers(BaseModel):
    aesthetic: str = Field(..., description="Primary style: minimalist | bold | classic | creative | sporty | streetwear")
    interest: str = Field(default="all", description="Product category or 'all' selected from the quiz")
    budget: str = Field(..., description="Budget key selected from the quiz")
    occasion: str = Field(..., description="everyday | work | sport | evening | travel")
    priority: str | None = Field(default=None, description="Optional priority: quality | design | innovation | comfort")
    secondary_style: str | None = Field(default=None, description="Optional secondary style to blend")
    gender: str | None = Field(default=None, description="Optional gender preference: all | homme | femme")
    outfit_categories: str | None = Field(default=None, description="Comma-separated outfit sections: hoodies,vestes,pantalons,accessoires")
    primary_piece: str | None = Field(default=None, description="First section in the requested outfit")


class StyleProfile(BaseModel):
    style_name: str
    summary: str
    keywords: list[str]
    categories: list[str]
    min_price: float
    max_price: float
    styles: list[str] = []
    gender: str | None = None
    answers: dict[str, str] = {}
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
    strict: bool = False


class ChatbotRequest(BaseModel):
    message: str = Field(..., min_length=1)
    profile: StyleProfile | None = None


class ChatbotResponse(BaseModel):
    reply: str
    ai_powered: bool = False
    provider: str = "local-fallback"
    products: list[ProductOut] = []
