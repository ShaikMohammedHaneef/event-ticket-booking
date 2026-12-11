from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.schemas.auth_schema import RegisterRequest, UserResponse
from app.services.auth_service import AuthService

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