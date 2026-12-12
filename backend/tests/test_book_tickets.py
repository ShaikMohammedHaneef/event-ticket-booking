
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import UUID, uuid4

from app.models.booking import Booking
from app.models.event import Event

from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

from app.db.database import get_db
from app.main import app as fastapi_app
from app.repositories.booking_repository import BookingRepository
from tests.conftest import TestingSessionLocal

EVENTS_URL = "/api/events"
REGISTER_URL = "/api/auth/register"
LOGIN_URL = "/api/auth/login"
PASSWORD = "StrongPass123!"


def create_event(
    db_session,
    *,
    available_seats=10,
    starts_at=None,
    ticket_price=Decimal("12.50"),
):
    if starts_at is None:
        starts_at = datetime.now(timezone.utc) + timedelta(days=30)

    event = Event(
        event_code=f"BOOK-{uuid4().hex[:12]}",
        name="Booking Test Event",
        venue="Central Park",
        category="Music",
        starts_at=starts_at,
        ticket_price=ticket_price,
        total_seats=10,
        available_seats=available_seats,
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)
    return event


def register_and_login(client, email="booker@example.com"):
    response = client.post(
        REGISTER_URL,
        json={
            "full_name": "Booking User",
            "email": email,
            "password": PASSWORD,
        },
    )
    assert response.status_code == 201
    user = response.json()

    response = client.post(
        LOGIN_URL,
        json={"email": email, "password": PASSWORD},
    )
    assert response.status_code == 200
    headers = {"Authorization": f"Bearer {response.json()['access_token']}"}
    return user, headers


def book(client, event_id, tickets, headers=None):
    return client.post(
        f"{EVENTS_URL}/{event_id}/book",
        json={"tickets": tickets},
        headers=headers,
    )


def test_book_01_book_one_ticket(client, db_session):
    _, headers = register_and_login(client)
    event = create_event(db_session)

    response = book(client, event.id, 1, headers)

    assert response.status_code == 201
    assert response.json()["tickets"] == 1


def test_book_02_book_multiple_tickets(client, db_session):
    _, headers = register_and_login(client)
    event = create_event(db_session)

    response = book(client, event.id, 3, headers)

    assert response.status_code == 201
    assert response.json()["tickets"] == 3


def test_book_03_zero_tickets_returns_422(client, db_session):
    _, headers = register_and_login(client)
    event = create_event(db_session)

    response = book(client, event.id, 0, headers)

    assert response.status_code == 422


def test_book_04_negative_ticket_quantity_returns_422(client, db_session):
    _, headers = register_and_login(client)
    event = create_event(db_session)

    response = book(client, event.id, -1, headers)

    assert response.status_code == 422


def test_book_05_cannot_book_more_tickets_than_available(client, db_session):
    _, headers = register_and_login(client)
    event = create_event(db_session, available_seats=2)

    response = book(client, event.id, 3, headers)

    assert response.status_code == 409


def test_book_06_cannot_book_sold_out_event(client, db_session):
    _, headers = register_and_login(client)
    event = create_event(db_session, available_seats=0)

    response = book(client, event.id, 1, headers)

    assert response.status_code == 409


def test_book_07_nonexistent_event_returns_404(client, db_session):
    _, headers = register_and_login(client)

    response = book(client, uuid4(), 1, headers)

    assert response.status_code == 404


def test_book_08_cannot_book_past_event(client, db_session):
    _, headers = register_and_login(client)
    event = create_event(
        db_session,
        starts_at=datetime.now(timezone.utc) - timedelta(days=1),
    )

    response = book(client, event.id, 1, headers)

    assert response.status_code == 409


def test_book_09_booking_without_authentication_returns_401(client, db_session):
    event = create_event(db_session)

    response = book(client, event.id, 1)

    assert response.status_code == 401


def test_book_10_booking_belongs_to_authenticated_user(client, db_session):
    user, headers = register_and_login(client)
    event = create_event(db_session)

    response = book(client, event.id, 1, headers)

    assert response.status_code == 201
    assert response.json()["user_id"] == user["id"]


def test_book_11_booking_total_is_quantity_times_unit_price(client, db_session):
    _, headers = register_and_login(client)
    event = create_event(db_session, ticket_price=Decimal("12.50"))

    response = book(client, event.id, 3, headers)

    assert response.status_code == 201
    assert Decimal(response.json()["unit_price"]) == Decimal("12.50")
    assert Decimal(response.json()["total_price"]) == Decimal("37.50")


def test_book_12_available_seats_decrease_after_booking(client, db_session):
    _, headers = register_and_login(client)
    event = create_event(db_session, available_seats=10)

    response = book(client, event.id, 3, headers)

    assert response.status_code == 201
    db_session.refresh(event)
    assert event.available_seats == 7


def test_book_13_booking_is_persisted(client, db_session):
    _, headers = register_and_login(client)
    event = create_event(db_session)

    response = book(client, event.id, 2, headers)

    assert response.status_code == 201
    booking = db_session.get(Booking, UUID(response.json()["id"]))

    assert booking is not None
    assert booking.event_id == event.id
    assert booking.tickets == 2


def test_book_14_successful_booking_starts_confirmed(client, db_session):
    _, headers = register_and_login(client)
    event = create_event(db_session)

    response = book(client, event.id, 1, headers)

    assert response.status_code == 201
    assert response.json()["status"] == "CONFIRMED"


def test_book_15_booking_timestamp_is_recorded(client, db_session):
    _, headers = register_and_login(client)
    event = create_event(db_session)

    response = book(client, event.id, 1, headers)

    assert response.status_code == 201
    booking = db_session.get(Booking, UUID(response.json()["id"]))

    assert booking is not None
    assert booking.booked_at is not None


def test_book16_booking_exactly_all_remaining_seats(client, db_session):
    event = create_event(db_session, available_seats=2)
    _, headers = register_and_login(client)

    response = book(client, event.id, 2, headers)

    assert response.status_code == 201
    assert response.json()["tickets"] == 2

    db_session.refresh(event)
    assert event.available_seats == 0


# Additional imports


def _post_booking_concurrently(event_id, headers, tickets=1):
    with TestClient(fastapi_app) as concurrent_client:
        return book(concurrent_client, event_id, tickets, headers)


def _use_independent_db_session():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


def _run_concurrent_bookings(headers_list, event_id, tickets=1):
    original_override = fastapi_app.dependency_overrides[get_db]
    fastapi_app.dependency_overrides[get_db] = _use_independent_db_session

    try:
        with ThreadPoolExecutor(max_workers=len(headers_list)) as executor:
            futures = [
                executor.submit(
                    _post_booking_concurrently,
                    event_id,
                    headers,
                    tickets,
                )
                for headers in headers_list
            ]
            return [future.result() for future in futures]
    finally:
        fastapi_app.dependency_overrides[get_db] = original_override


def _booking_count(db_session, event_id):
    return db_session.scalar(
        select(func.count(Booking.id)).where(Booking.event_id == event_id)
    )


def test_book_17_one_more_than_remaining_seats_is_rejected(client, db_session):
    _, headers = register_and_login(client)
    event = create_event(db_session, available_seats=2)

    response = book(client, event.id, 3, headers)

    assert response.status_code == 409
    db_session.refresh(event)
    assert event.available_seats == 2
    assert _booking_count(db_session, event.id) == 0


def test_book_18_two_users_cannot_book_the_same_last_ticket(client, db_session):
    event = create_event(db_session, available_seats=1)
    users = [
        register_and_login(client, email=f"last-seat-{index}@example.com")
        for index in range(2)
    ]

    responses = _run_concurrent_bookings(
        [headers for _, headers in users],
        event.id,
    )

    assert sorted(response.status_code for response in responses) == [201, 409]
    db_session.expire_all()
    saved_event = db_session.get(Event, event.id)
    assert saved_event is not None
    assert saved_event.available_seats == 0
    assert _booking_count(db_session, event.id) == 1



def test_book_20_database_failure_rolls_back_seat_and_booking_changes(
    client, db_session, monkeypatch
):
    _, headers = register_and_login(client)
    event = create_event(db_session, available_seats=5)

    def fail_after_booking_flush(db, booking):
        db.add(booking)
        db.flush()
        raise RuntimeError("Simulated booking transaction failure")

    monkeypatch.setattr(
        BookingRepository,
        "create",
        staticmethod(fail_after_booking_flush),
    )

    with pytest.raises(RuntimeError, match="Simulated booking transaction failure"):
        book(client, event.id, 2, headers)

    db_session.expire_all()
    saved_event = db_session.get(Event, event.id)
    assert saved_event is not None
    assert saved_event.available_seats == 5
    assert _booking_count(db_session, event.id) == 0