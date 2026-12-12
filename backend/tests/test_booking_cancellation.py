from tests.test_book_tickets import (
    register_and_login,
    create_event,
    book,
    _use_independent_db_session,
)
from uuid import uuid4, UUID
from datetime import datetime, timezone, timedelta
from concurrent.futures import ThreadPoolExecutor
from fastapi.testclient import TestClient

from app.main import app as fastapi_app
from app.db.database import get_db
from app.models.booking import Booking
from app.models.event import Event

BOOKINGS_URL = "/api/bookings"


def cancel_booking(client, booking_id, headers=None):
    return client.post(
        f"{BOOKINGS_URL}/{booking_id}/cancel",
        headers=headers,
    )


def create_confirmed_booking(client, db_session, email="cancel-user@example.com"):
    _, headers = register_and_login(client, email=email)
    event = create_event(db_session)
    response = book(client, event.id, 1, headers)
    assert response.status_code == 201
    return event, response.json(), headers


def test_can_01_cancel_valid_booking(client, db_session):
    _, booking, headers = create_confirmed_booking(client, db_session)

    response = cancel_booking(client, booking["id"], headers)

    assert response.status_code == 200


def test_can_02_cancel_nonexistent_booking_returns_404(client, db_session):
    _, headers = register_and_login(client)

    response = cancel_booking(client, uuid4(), headers)

    assert response.status_code == 404


def test_can_03_user_cannot_cancel_another_users_booking(client, db_session):
    event, booking, _ = create_confirmed_booking(client, db_session)
    _, other_user_headers = register_and_login(
        client, email="different-user@example.com"
    )

    response = cancel_booking(client, booking["id"], other_user_headers)

    assert response.status_code == 403
    db_session.refresh(event)
    saved_booking = db_session.get(Booking, UUID(booking["id"]))
    assert saved_booking is not None
    assert saved_booking.status == "CONFIRMED"
    assert event.available_seats == 9


def test_can_04_cannot_cancel_booking_twice(client, db_session):
    event, booking, headers = create_confirmed_booking(client, db_session)

    first_response = cancel_booking(client, booking["id"], headers)
    assert first_response.status_code == 200

    second_response = cancel_booking(client, booking["id"], headers)

    assert second_response.status_code == 422
    db_session.refresh(event)
    assert event.available_seats == 10


def test_can_05_cancel_booking_before_event_starts(client, db_session):
    _, booking, headers = create_confirmed_booking(client, db_session)

    response = cancel_booking(client, booking["id"], headers)

    assert response.status_code == 200


def test_can_06_reject_cancellation_after_event_start(client, db_session):
    event, booking, headers = create_confirmed_booking(client, db_session)
    event.starts_at = datetime.now(timezone.utc) - timedelta(minutes=1)
    db_session.commit()

    response = cancel_booking(client, booking["id"], headers)

    assert response.status_code == 422


def test_can_07_cancel_booking_without_authentication_returns_401(
    client, db_session
):
    _, booking, _ = create_confirmed_booking(client, db_session)

    response = cancel_booking(client, booking["id"])

    assert response.status_code == 401


def test_can_08_cancelled_booking_has_cancelled_status(client, db_session):
    _, booking, headers = create_confirmed_booking(client, db_session)

    response = cancel_booking(client, booking["id"], headers)

    assert response.status_code == 200
    assert response.json()["status"] == "CANCELLED"


def test_can_09_cancellation_restores_available_seats(client, db_session):
    event, booking, headers = create_confirmed_booking(client, db_session)

    response = cancel_booking(client, booking["id"], headers)

    assert response.status_code == 200
    db_session.refresh(event)
    assert event.available_seats == 10


def test_can_10_cancellation_restores_seats_only_once(client, db_session):
    event, booking, headers = create_confirmed_booking(client, db_session)

    assert cancel_booking(client, booking["id"], headers).status_code == 200
    assert cancel_booking(client, booking["id"], headers).status_code == 422

    db_session.refresh(event)
    assert event.available_seats == 10


def test_can_11_cancellation_is_persisted(client, db_session):
    _, booking, headers = create_confirmed_booking(client, db_session)

    response = cancel_booking(client, booking["id"], headers)

    assert response.status_code == 200
    saved_booking = db_session.get(Booking, UUID(booking["id"]))
    assert saved_booking is not None
    assert saved_booking.status == "CANCELLED"
    assert saved_booking.cancelled_at is not None


def test_can_12_other_users_booking_remains_unchanged(client, db_session):
    event, booking, _ = create_confirmed_booking(client, db_session)
    _, other_user_headers = register_and_login(
        client, email="not-the-owner@example.com"
    )

    response = cancel_booking(client, booking["id"], other_user_headers)

    assert response.status_code == 403
    db_session.refresh(event)
    saved_booking = db_session.get(Booking, UUID(booking["id"]))
    assert saved_booking is not None
    assert saved_booking.status == "CONFIRMED"
    assert saved_booking.cancelled_at is None
    assert event.available_seats == 9


def test_can_13_cancellation_at_event_start_is_rejected(
    client, db_session, monkeypatch
):
    event, booking, headers = create_confirmed_booking(client, db_session)
    deadline = event.starts_at
    event.starts_at = deadline
    db_session.commit()

    class FrozenDateTime(datetime):
        @classmethod
        def now(cls, tz=None):
            if tz is None:
                return deadline.replace(tzinfo=None)
            return deadline.astimezone(tz)

    monkeypatch.setattr(
        "app.services.booking_service.datetime",
        FrozenDateTime,
    )

    response = cancel_booking(client, booking["id"], headers)

    assert response.status_code == 422


def test_can_14_cancellation_after_event_started_is_rejected(
    client, db_session
):
    event, booking, headers = create_confirmed_booking(client, db_session)
    event.starts_at = datetime.now(timezone.utc) - timedelta(days=1)
    db_session.commit()

    response = cancel_booking(client, booking["id"], headers)

    assert response.status_code == 422


def _post_cancellation_concurrently(booking_id, headers):
    with TestClient(fastapi_app) as concurrent_client:
        return cancel_booking(concurrent_client, booking_id, headers)


def _run_concurrent_cancellations(booking_id, headers):
    original_override = fastapi_app.dependency_overrides[get_db]
    fastapi_app.dependency_overrides[get_db] = _use_independent_db_session

    try:
        with ThreadPoolExecutor(max_workers=2) as executor:
            futures = [
                executor.submit(
                    _post_cancellation_concurrently,
                    booking_id,
                    headers,
                )
                for _ in range(2)
            ]
            return [future.result() for future in futures]
    finally:
        fastapi_app.dependency_overrides[get_db] = original_override


def test_can_15_simultaneous_cancellations_restore_seats_only_once(
    client, db_session
):
    event, booking, headers = create_confirmed_booking(client, db_session)

    responses = _run_concurrent_cancellations(booking["id"], headers)

    assert sorted(response.status_code for response in responses) == [200, 422]
    db_session.expire_all()
    saved_event = db_session.get(Event, event.id)
    saved_booking = db_session.get(Booking, UUID(booking["id"]))

    assert saved_event is not None
    assert saved_event.available_seats == 10
    assert saved_booking is not None
    assert saved_booking.status == "CANCELLED"