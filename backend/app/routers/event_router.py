from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from uuid import UUID
from decimal import Decimal
from datetime import datetime

from app.db.database import get_db
from app.core.security import require_role, get_current_user
from app.services.schemas.event_schema import (
    EventCreateRequest,
    EventResponse,
    EventUpdateRequest,
    AddSeatsRequest,
)
from app.services.schemas.booking_schema import BookingCreateRequest, BookingResponse
from app.services.booking_service import BookingService
from app.services.event_service import EventService
from app.models.user import User
from app.core.security import require_role

event_router = APIRouter(
    prefix="/api/events",
    tags=["Events"],
)


@event_router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_event(
    event_data: EventCreateRequest,
    db: Session = Depends(get_db),
    current_user=Depends(require_role("ADMIN")),
):
    return EventService.create_event(db, event_data)


@event_router.get(
    "",
    response_model=list[EventResponse],
    status_code=status.HTTP_200_OK,
)
def get_upcoming_events(
    db: Session = Depends(get_db),
):
    return EventService.get_upcoming_events(db)


@event_router.get(
    "/search",
    response_model=list[EventResponse],
    status_code=status.HTTP_200_OK,
)
def search_events(
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
    db: Session = Depends(get_db),
):
    return EventService.search_events(
        db=db,
        name=name,
        venue=venue,
        category=category,
        start_date=start_date,
        end_date=end_date,
        min_price=min_price,
        max_price=max_price,
    )


@event_router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: UUID,
    event_data: EventUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("ADMIN")),
):
    return EventService.update_event(
        db=db,
        event_id=event_id,
        event_data=event_data,
    )


@event_router.delete("/{event_id}")
def delete_event(
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("ADMIN")),
):
    EventService.delete_event(
        db=db,
        event_id=event_id,
    )

    return {"message": "Event deleted successfully"}

@event_router.post("/{event_id}/add-seats", response_model=EventResponse)
def add_seats(
    event_id: UUID,
    request: AddSeatsRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("ADMIN")),
):
    return EventService.add_seats(
        db,
        event_id,
        request.seats,
    )


@event_router.post(
    "/{event_id}/book",
    response_model=BookingResponse,
    status_code=201
)
def book_tickets(
    event_id: UUID,
    request: BookingCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return BookingService.book_tickets(
        db=db,
        event_id=event_id,
        user_id=current_user.id,
        tickets=request.tickets
    )