from sqlalchemy import select, update
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from decimal import Decimal

from app.models.event import Event


class EventRepository:

    @staticmethod
    def get_by_event_code(db: Session, event_code: str):
        statement = select(Event).where(
            Event.event_code.ilike(event_code)
        )
        return db.scalar(statement)

    @staticmethod
    def create(db: Session, event: Event):
        db.add(event)
        db.commit()
        db.refresh(event)
        return event

    @staticmethod
    def get_upcoming_events(db: Session):
        statement = (
            select(Event)
            .where(
                Event.starts_at > datetime.now(timezone.utc),
                Event.is_deleted.is_(False),
            )
            .order_by(Event.starts_at.asc())
        )

        return db.scalars(statement).all()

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
        statement = select(Event).where(
            Event.starts_at > datetime.now(timezone.utc),
            Event.is_deleted.is_(False),
        )
        if name:
            statement = statement.where(Event.name.ilike(f"%{name}%"))

        if venue:
            statement = statement.where(Event.venue.ilike(f"%{venue}%"))

        if category:
            statement = statement.where(Event.category.ilike(f"%{category}%"))

        if start_date:
            statement = statement.where(Event.starts_at >= start_date)

        if end_date:
            statement = statement.where(Event.starts_at <= end_date)

        if min_price is not None:
            statement = statement.where(Event.ticket_price >= min_price)

        if max_price is not None:
            statement = statement.where(Event.ticket_price <= max_price)

        statement = statement.order_by(Event.starts_at.asc())

        return db.scalars(statement).all()

    @staticmethod
    def get_by_id(db: Session, event_id):
        return db.get(Event, event_id)


    @staticmethod
    def update(db: Session, event: Event):
        db.commit()
        db.refresh(event)
        return event


    @staticmethod
    def delete(db: Session, event: Event):
        event.is_deleted = True
        db.commit()
        db.refresh(event)
        return event

    @staticmethod
    def add_seats(db: Session, event: Event, seats: int):
        event.total_seats += seats
        event.available_seats += seats

        db.commit()
        db.refresh(event)

        return event

    @staticmethod
    def reserve_seats(db: Session, event_id, tickets: int):
        statement = (
            update(Event)
            .where(
                Event.id == event_id,
                Event.is_deleted.is_(False),
                Event.starts_at > datetime.now(timezone.utc),
                Event.available_seats >= tickets,
            )
            .values(
                available_seats=Event.available_seats - tickets
            )
            .returning(Event.id)
        )

        return db.execute(statement).scalar_one_or_none()

    @staticmethod
    def restore_seats(db: Session, event_id, tickets: int):
        statement = (
            update(Event)
            .where(Event.id == event_id)
            .values(
                available_seats=Event.available_seats + tickets
            )
        )

        db.execute(statement)