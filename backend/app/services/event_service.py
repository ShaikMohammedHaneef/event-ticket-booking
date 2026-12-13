from fastapi import HTTPException
from sqlalchemy.orm import Session

from datetime import datetime
from decimal import Decimal
from uuid import UUID
from app.models.event import Event
from app.repositories.event_repository import EventRepository
from app.services.schemas.event_schema import EventCreateRequest
from app.services.schemas.event_schema import EventUpdateRequest


class EventService:

    @staticmethod
    def create_event(db: Session, event_data: EventCreateRequest):

        # Check whether event code already exists
        existing_event = EventRepository.get_by_event_code(
            db, event_data.event_code
        )

        if existing_event:
            raise HTTPException(
                status_code=409,
                detail="Event code already exists",
            )

        # Create event object
        new_event = Event(
            event_code=event_data.event_code,
            name=event_data.name,
            venue=event_data.venue,
            category=event_data.category,
            starts_at=event_data.starts_at,
            ticket_price=event_data.ticket_price,
            total_seats=event_data.total_seats,
            available_seats=event_data.total_seats,
        )

        return EventRepository.create(db, new_event)

    @staticmethod
    def get_upcoming_events(db: Session):
        return EventRepository.get_upcoming_events(db)

    @staticmethod
    def search_events(
        db: Session,
        name: str | None = None,
        venue: str | None = None,
        category: str | None = None,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
        min_price: Decimal | None = None,
        max_price: Decimal | None = None,
    ):
        return EventRepository.search_events(
            db=db,
            name=name,
            venue=venue,
            category=category,
            start_date=start_date,
            end_date=end_date,
            min_price=min_price,
            max_price=max_price,
        )


    @staticmethod
    def update_event(
        db: Session,
        event_id,
        event_data: EventUpdateRequest
    ):
        event = EventRepository.get_by_id(db, event_id)

        if not event or event.is_deleted:
            raise HTTPException(
                status_code=404,
                detail="Event not found"
            )

        existing_event = EventRepository.get_by_event_code(
            db, event_data.event_code
        )

        if existing_event and existing_event.id != event.id:
            raise HTTPException(
                status_code=409,
                detail="Event code already exists"
            )

        event.event_code = event_data.event_code
        event.name = event_data.name
        event.venue = event_data.venue
        event.category = event_data.category
        event.starts_at = event_data.starts_at
        event.ticket_price = event_data.ticket_price

        return EventRepository.update(db, event)


    @staticmethod
    def delete_event(db: Session, event_id):
        event = EventRepository.get_by_id(db, event_id)

        if not event or event.is_deleted:
            raise HTTPException(
                status_code=404,
                detail="Event not found"
            )

        return EventRepository.delete(db, event)

    @staticmethod
    def add_seats(db: Session, event_id: UUID, seats: int):
        event = EventRepository.get_by_id(db, event_id)

        if not event or event.is_deleted:
            raise HTTPException(
                status_code=404,
                detail="Event not found"
            )

        return EventRepository.add_seats(db, event, seats)