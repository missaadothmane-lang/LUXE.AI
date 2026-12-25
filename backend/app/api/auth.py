import html
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.db.schemas import TokenOut, UserCreate, UserLogin, UserOut, UserProfileUpdate
from app.models.user import User, UserRole, UserStatus
from app.services.auth_service import create_access_token, decode_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login", auto_error=False)


def get_current_user(token: str | None = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    payload = decode_access_token(token)
    email = payload.get("sub") if payload else None
    user = db.query(User).filter(User.email == email).first() if email else None
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    if user.status == UserStatus.DISABLED:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User account is disabled")
    return user


def get_current_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
    return current_user


get_admin_user = get_current_admin


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    role = UserRole.ADMIN if db.query(User).count() == 0 else UserRole.CLIENT
    user = User(
        name=html.escape(payload.name.strip()),
        email=payload.email.strip(),
        password=hash_password(payload.password),
        role=role,
        status=UserStatus.ACTIVE,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    try:
        from app.services.notification_service import create_notification
        create_notification(
            db,
            title="Nouveau client inscrit",
            message=f"L'utilisateur {user.name} ({user.email}) s'est inscrit.",
            notification_type="USER"
        )
    except Exception:
        pass
    token = create_access_token({"sub": user.email})
    return {"access_token": token, "user": user}


@router.post("/login", response_model=TokenOut)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_access_token({"sub": user.email})
    return {"access_token": token, "user": user}


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return current_user


@router.patch("/me", response_model=TokenOut)
def update_me(
    payload: UserProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    data = payload.model_dump(exclude_unset=True)
    if "email" in data and db.query(User).filter(User.email == data["email"], User.id != current_user.id).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    password = data.pop("password", None)
    for key, value in data.items():
        if isinstance(value, str) and key in ["name", "address", "city"]:
            value = html.escape(value.strip())
        setattr(current_user, key, value)
    if password:
        current_user.password = hash_password(password)
    db.commit()
    db.refresh(current_user)
    token = create_access_token({"sub": current_user.email})
    return {"access_token": token, "user": current_user}



