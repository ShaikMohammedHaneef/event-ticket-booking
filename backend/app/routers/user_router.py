from fastapi import APIRouter, Depends

from app.core.security import get_current_user
from app.models.user import User
from app.services.schemas.auth_schema import UserResponse

user_router = APIRouter(prefix="/api/users", tags=["Users"])


@user_router.get("/me", response_model=UserResponse)
def get_user_profile(
    current_user: User = Depends(get_current_user)
):
    return current_user