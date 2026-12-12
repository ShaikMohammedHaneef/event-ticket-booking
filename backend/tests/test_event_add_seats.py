import pytest
from uuid import UUID, uuid4
from app.models.event import Event
from tests.test_event_update_delete import (
    create_admin,
    event_payload,
    LOGIN_URL,
    REGISTER_URL,
    EVENTS_URL,
    PASSWORD,
)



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

def test_evt_29_admin_adds_seats(client, db_session):
    headers = admin_headers(client, db_session)
    event = create_event(client, headers)

    response = client.post(
        f"{EVENTS_URL}/{event['id']}/add-seats",
        json={"seats": 25},
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["total_seats"] == 125
    assert response.json()["available_seats"] == 125


@pytest.mark.parametrize("seats", [0, -5])
def test_evt_30_31_add_invalid_seat_count_returns_422(
    client, db_session, seats
):
    headers = admin_headers(client, db_session)
    event = create_event(client, headers)

    response = client.post(
        f"{EVENTS_URL}/{event['id']}/add-seats",
        json={"seats": seats},
        headers=headers,
    )

    assert response.status_code == 422


def test_evt_32_add_seats_to_nonexistent_event_returns_404(
    client, db_session
):
    headers = admin_headers(client, db_session)

    response = client.post(
        f"{EVENTS_URL}/{uuid4()}/add-seats",
        json={"seats": 10},
        headers=headers,
    )

    assert response.status_code == 404


def test_evt_33_user_cannot_add_seats(client, db_session):
    headers = admin_headers(client, db_session)
    event = create_event(client, headers)
    user_headers = register_user_and_get_headers(client)

    response = client.post(
        f"{EVENTS_URL}/{event['id']}/add-seats",
        json={"seats": 10},
        headers=user_headers,
    )

    assert response.status_code == 403


def test_evt_34_added_seats_are_persisted(client, db_session):
    headers = admin_headers(client, db_session)
    event_data = create_event(client, headers)

    response = client.post(
        f"{EVENTS_URL}/{event_data['id']}/add-seats",
        json={"seats": 20},
        headers=headers,
    )

    assert response.status_code == 200

    event = db_session.get(Event, UUID(event_data["id"]))
    assert event is not None
    assert event.total_seats == 120
    assert event.available_seats == 120