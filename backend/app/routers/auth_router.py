from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.services.schemas.auth_schema import RegisterRequest, UserResponse, LoginRequest, LoginResponse
from app.services.auth_service import AuthService
from app.core.security import get_current_user
from app.models.user import User

auth_router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)


@auth_router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register_user(
    user_data: RegisterRequest,
    db: Session = Depends(get_db)
):
    return AuthService.register_user(db, user_data)


@auth_router.post(
    "/login",
    response_model=LoginResponse,
    status_code=status.HTTP_200_OK
)
def login_user(
    credentials: LoginRequest,
    db: Session = Depends(get_db)
):
    return AuthService.login_user(db, credentials)

@auth_router.get(
    "/me",
    response_model=UserResponse,
    status_code=status.HTTP_200_OK
)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user