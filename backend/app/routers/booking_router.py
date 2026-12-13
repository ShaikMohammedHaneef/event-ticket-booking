from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from uuid import UUID

from app.db.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.services.schemas.booking_schema import MyBookingResponse, BookingResponse
from app.services.booking_service import BookingService

booking_router = APIRouter(
    prefix="/api/bookings",
    tags=["Bookings"]
)


@booking_router.get("/me", response_model=list[MyBookingResponse])
def get_my_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return BookingService.get_my_bookings(
        db=db,
        user_id=current_user.id
    )

@booking_router.post(
    "/{booking_id}/cancel",
    response_model=BookingResponse
)
def cancel_booking(
    booking_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return BookingService.cancel_booking(
        db=db,
        booking_id=booking_id,
        user_id=current_user.id
    )