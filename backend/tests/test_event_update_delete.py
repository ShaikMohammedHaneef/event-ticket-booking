# tests/test_event_update_delete.py

from datetime import datetime, timedelta, timezone
from uuid import UUID, uuid4

from app.core.security import hash_password
from app.models.event import Event
from app.models.user import User

EVENTS_URL = "/api/events"
REGISTER_URL = "/api/auth/register"
LOGIN_URL = "/api/auth/login"

PASSWORD = "StrongPass123!"


def event_payload(**overrides):
    payload = {
        "event_code": "SUMMER-2026",
        "name": "Summer Festival",
        "venue": "Central Park",
        "category": "Music",
        "starts_at": (
            datetime.now(timezone.utc) + timedelta(days=30)
        ).isoformat(),
        "ticket_price": 25.00,
        "total_seats": 100,
    }
    payload.update(overrides)
    return payload


def create_admin(db_session):
    admin = User(
        full_name="Admin Example",
        email="admin@example.com",
        password_hash=hash_password(PASSWORD),
        role="ADMIN",
    )
    db_session.add(admin)
    db_session.commit()


def admin_headers(client, db_session):
    create_admin(db_session)
    response = client.post(
        LOGIN_URL,
        json={"email": "admin@example.com", "password": PASSWORD},
    )
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def register_user_and_get_headers(client):
    response = client.post(
        REGISTER_URL,
        json={
            "full_name": "User Example",
            "email": "user@example.com",
            "password": PASSWORD,
        },
    )
    assert response.status_code == 201

    response = client.post(
        LOGIN_URL,
        json={"email": "user@example.com", "password": PASSWORD},
    )
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def create_event(client, headers):
    response = client.post(
        EVENTS_URL,
        json=event_payload(),
        headers=headers,
    )
    assert response.status_code == 201
    return response.json()


def test_evt_22_admin_updates_event_with_valid_details(client, db_session):
    headers = admin_headers(client, db_session)
    event = create_event(client, headers)
    updated_payload = event_payload(
        name="Updated Festival",
        venue="Riverside Park",
    )

    response = client.put(
        f"{EVENTS_URL}/{event['id']}",
        json=updated_payload,
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Updated Festival"
    assert response.json()["venue"] == "Riverside Park"


def test_evt_23_update_nonexistent_event_returns_404(client, db_session):
    headers = admin_headers(client, db_session)

    response = client.put(
        f"{EVENTS_URL}/{uuid4()}",
        json=event_payload(),
        headers=headers,
    )

    assert response.status_code == 404


def test_evt_24_update_event_with_invalid_details_returns_422(
    client, db_session
):
    headers = admin_headers(client, db_session)
    event = create_event(client, headers)

    response = client.put(
        f"{EVENTS_URL}/{event['id']}",
        json=event_payload(name="AB"),
        headers=headers,
    )

    assert response.status_code == 422


def test_evt_25_user_cannot_update_event(client, db_session):
    headers = admin_headers(client, db_session)
    event = create_event(client, headers)
    user_headers = register_user_and_get_headers(client)

    response = client.put(
        f"{EVENTS_URL}/{event['id']}",
        json=event_payload(name="Updated Festival"),
        headers=user_headers,
    )

    assert response.status_code == 403


def test_evt_26_admin_soft_deletes_existing_event(client, db_session):
    headers = admin_headers(client, db_session)
    event_data = create_event(client, headers)

    response = client.delete(
        f"{EVENTS_URL}/{event_data['id']}",
        headers=headers,
    )

    assert response.status_code == 200

    event = db_session.get(Event, UUID(event_data["id"]))
    assert event is not None
    assert event.is_deleted is True


def test_evt_27_delete_nonexistent_event_returns_404(client, db_session):
    headers = admin_headers(client, db_session)

    response = client.delete(
        f"{EVENTS_URL}/{uuid4()}",
        headers=headers,
    )

    assert response.status_code == 404


def test_evt_28_user_cannot_delete_event(client, db_session):
    headers = admin_headers(client, db_session)
    event = create_event(client, headers)
    user_headers = register_user_and_get_headers(client)

    response = client.delete(
        f"{EVENTS_URL}/{event['id']}",
        headers=user_headers,
    )

    assert response.status_code == 403


def test_evt_update_duplicate_event_code_returns_409(
    client, db_session
):
    headers = admin_headers(client, db_session)

    first_event = create_event(client, headers)

    second_response = client.post(
        EVENTS_URL,
        json=event_payload(event_code="WINTER-2026"),
        headers=headers,
    )
    assert second_response.status_code == 201

    response = client.put(
        f"{EVENTS_URL}/{second_response.json()['id']}",
        json=event_payload(event_code=first_event["event_code"]),
        headers=headers,
    )

    assert response.status_code == 409