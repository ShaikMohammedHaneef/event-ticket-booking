from fastapi import APIRouter, Depends

from app.core.security import require_role
from app.models.user import User

admin_router = APIRouter(prefix="/api/admin", tags=["Admin"])


@admin_router.get("/dashboard")
def get_admin_dashboard(
    current_user: User = Depends(require_role("ADMIN"))
):
    return {"message": "Welcome to the admin dashboard"}