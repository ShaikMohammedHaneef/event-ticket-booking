from datetime import datetime, timezone, timedelta
from decimal import Decimal
from uuid import UUID, uuid4

import pytest
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.booking import Booking
from app.models.event import Event
from app.models.user import User
from app.services.booking_service import BookingService

from tests.test_booking_cancellation import (
    create_confirmed_booking,
    cancel_booking,
)


def test_db_08_failed_cancellation_rolls_back_all_changes(
    client, db_session, monkeypatch
):
    event, booking, headers = create_confirmed_booking(
        client, db_session
    )

    def fail_seat_restoration(db, event_id, tickets):
        raise Exception("Simulated database failure")

    monkeypatch.setattr(
        "app.repositories.event_repository.EventRepository.restore_seats",
        fail_seat_restoration,
    )

    with pytest.raises(
        Exception, match="Simulated database failure"
    ):
        BookingService.cancel_booking(
            db=db_session,
            booking_id=UUID(booking["id"]),
            user_id=UUID(booking["user_id"]),
        )

    db_session.expire_all()

    saved_booking = db_session.get(
        Booking, UUID(booking["id"])
    )
    saved_event = db_session.get(Event, event.id)

    assert saved_booking.status == "CONFIRMED"
    assert saved_booking.cancelled_at is None
    assert saved_event.available_seats == 9


def test_db_09_database_rejects_duplicate_event_code(db_session):
    event = Event(
        event_code="DB-TEST-09",
        name="First Event",
        venue="Test Venue",
        category="Music",
        starts_at=datetime.now(timezone.utc) + timedelta(days=10),
        ticket_price=Decimal("500.00"),
        total_seats=100,
        available_seats=100,
    )

    db_session.add(event)
    db_session.commit()

    duplicate_event = Event(
        event_code="DB-TEST-09",
        name="Second Event",
        venue="Another Venue",
        category="Sports",
        starts_at=datetime.now(timezone.utc) + timedelta(days=15),
        ticket_price=Decimal("300.00"),
        total_seats=50,
        available_seats=50,
    )

    db_session.add(duplicate_event)

    with pytest.raises(IntegrityError):
        db_session.commit()

    db_session.rollback()


def test_db_10_database_rejects_duplicate_user_email(db_session):
    user = User(
        full_name="First User",
        email="dbtest@example.com",
        password_hash="hashed_password",
    )

    db_session.add(user)
    db_session.commit()

    duplicate_user = User(
        full_name="Second User",
        email="dbtest@example.com",
        password_hash="another_hash",
    )

    db_session.add(duplicate_user)

    with pytest.raises(IntegrityError):
        db_session.commit()

    db_session.rollback()


def test_db_11_database_rejects_invalid_foreign_keys(db_session):
    booking = Booking(
        user_id=uuid4(),
        event_id=uuid4(),
        tickets=2,
        unit_price=Decimal("500.00"),
        total_price=Decimal("1000.00"),
        status="CONFIRMED",
        booked_at=datetime.now(timezone.utc),
    )

    db_session.add(booking)

    with pytest.raises(IntegrityError):
        db_session.commit()

    db_session.rollback()


def test_db_12_data_persists_across_sessions(db_session):
    event = Event(
        event_code="DB-TEST-12",
        name="Persistence Test Event",
        venue="Test Venue",
        category="Technology",
        starts_at=datetime.now(timezone.utc) + timedelta(days=10),
        ticket_price=Decimal("750.00"),
        total_seats=100,
        available_seats=100,
    )

    db_session.add(event)
    db_session.commit()

    event_id = event.id
    engine = db_session.get_bind()

    with Session(engine) as new_session:
        saved_event = new_session.get(Event, event_id)

        assert saved_event is not None
        assert saved_event.event_code == "DB-TEST-12"
        assert saved_event.name == "Persistence Test Event"
        assert saved_event.total_seats == 100