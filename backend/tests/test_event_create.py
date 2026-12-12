# tests/test_event_create.py

from decimal import Decimal
from uuid import UUID

import pytest

from app.core.security import hash_password
from app.models.event import Event
from app.models.user import User

EVENTS_URL = "/api/events"
REGISTER_URL = "/api/auth/register"
LOGIN_URL = "/api/auth/login"

ADMIN_EMAIL = "admin@example.com"
USER_EMAIL = "user@example.com"
PASSWORD = "StrongPass123!"


def event_payload(**overrides):
    payload = {
        "event_code": "SUMMER-2026",
        "name": "Summer Festival",
        "venue": "Central Park",
        "category": "Music",
        "starts_at": "2030-07-15T18:00:00Z",
        "ticket_price": 25.00,
        "total_seats": 100,
    }
    payload.update(overrides)
    return payload


def create_admin(db_session, email=ADMIN_EMAIL):
    admin = User(
        full_name="Admin Example",
        email=email,
        password_hash=hash_password(PASSWORD),
        role="ADMIN",
    )
    db_session.add(admin)
    db_session.commit()
    return admin


def register_user(client, email=USER_EMAIL):
    response = client.post(
        REGISTER_URL,
        json={
            "full_name": "User Example",
            "email": email,
            "password": PASSWORD,
        },
    )
    assert response.status_code == 201


def login_headers(client, email):
    response = client.post(
        LOGIN_URL,
        json={"email": email, "password": PASSWORD},
    )
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def admin_headers(client, db_session):
    create_admin(db_session)
    return login_headers(client, ADMIN_EMAIL)


def test_evt_01_admin_creates_event_with_valid_details(client, db_session):
    headers = admin_headers(client, db_session)

    response = client.post(
        EVENTS_URL,
        json=event_payload(),
        headers=headers,
    )

    assert response.status_code == 201


def test_evt_02_create_event_without_name_returns_422(client, db_session):
    headers = admin_headers(client, db_session)
    payload = event_payload()
    del payload["name"]

    response = client.post(EVENTS_URL, json=payload, headers=headers)

    assert response.status_code == 422


def test_evt_03_create_event_with_name_shorter_than_three_characters_returns_422(
    client, db_session
):
    headers = admin_headers(client, db_session)

    response = client.post(
        EVENTS_URL,
        json=event_payload(name="AB"),
        headers=headers,
    )

    assert response.status_code == 422


def test_evt_04_create_event_with_name_longer_than_150_characters_returns_422(
    client, db_session
):
    headers = admin_headers(client, db_session)

    response = client.post(
        EVENTS_URL,
        json=event_payload(name="A" * 151),
        headers=headers,
    )

    assert response.status_code == 422


def test_evt_05_create_event_with_blank_venue_returns_422(client, db_session):
    headers = admin_headers(client, db_session)

    response = client.post(
        EVENTS_URL,
        json=event_payload(venue=""),
        headers=headers,
    )

    assert response.status_code == 422


def test_evt_10_create_event_with_case_insensitive_duplicate_code_returns_409(
    client, db_session
):
    headers = admin_headers(client, db_session)

    first_response = client.post(
        EVENTS_URL,
        json=event_payload(event_code="SUMMER-2026"),
        headers=headers,
    )
    assert first_response.status_code == 201

    duplicate_response = client.post(
        EVENTS_URL,
        json=event_payload(event_code="summer-2026"),
        headers=headers,
    )

    assert duplicate_response.status_code == 409


def test_evt_11_user_cannot_create_event(client, db_session):
    register_user(client)
    headers = login_headers(client, USER_EMAIL)

    response = client.post(
        EVENTS_URL,
        json=event_payload(),
        headers=headers,
    )

    assert response.status_code == 403


def test_evt_12_created_event_is_persisted(client, db_session):
    from app.models.event import Event

    headers = admin_headers(client, db_session)
    payload = event_payload()

    response = client.post(EVENTS_URL, json=payload, headers=headers)

    assert response.status_code == 201
    created_event = db_session.get(Event, UUID(response.json()["id"]))

    assert created_event is not None
    assert created_event.event_code == payload["event_code"]
    assert created_event.name == payload["name"]
    assert created_event.venue == payload["venue"]
    assert created_event.ticket_price == Decimal("25.00")
    assert created_event.total_seats == 100
    assert created_event.available_seats == 100


def test_evt_13_create_event_with_past_date_returns_422(client, db_session):
    headers = admin_headers(client, db_session)

    response = client.post(
        EVENTS_URL,
        json=event_payload(starts_at="2020-01-01T10:00:00Z"),
        headers=headers,
    )

    assert response.status_code == 422