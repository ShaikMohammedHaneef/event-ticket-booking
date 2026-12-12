from tests.test_book_tickets import (
    register_and_login,
    create_event,
    book,
)
from datetime import datetime
from decimal import Decimal

MY_BOOKINGS_URL = "/api/bookings/me"


def test_myb_01_get_logged_in_users_bookings(client, db_session):
    user, headers = register_and_login(client)
    event = create_event(db_session)
    created = book(client, event.id, 2, headers)
    assert created.status_code == 201

    response = client.get(MY_BOOKINGS_URL, headers=headers)

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["id"] == created.json()["id"]
    assert response.json()[0]["user_id"] == user["id"]


def test_myb_02_returns_empty_list_when_user_has_no_bookings(client):
    _, headers = register_and_login(client)

    response = client.get(MY_BOOKINGS_URL, headers=headers)

    assert response.status_code == 200
    assert response.json() == []


def test_myb_03_does_not_return_another_users_bookings(client, db_session):
    _, first_user_headers = register_and_login(
        client, email="first-booker@example.com"
    )
    _, second_user_headers = register_and_login(
        client, email="second-booker@example.com"
    )
    event = create_event(db_session)

    first_booking = book(client, event.id, 1, first_user_headers)
    second_booking = book(client, event.id, 1, second_user_headers)
    assert first_booking.status_code == 201
    assert second_booking.status_code == 201

    response = client.get(MY_BOOKINGS_URL, headers=first_user_headers)

    assert response.status_code == 200
    bookings = response.json()
    assert [item["id"] for item in bookings] == [first_booking.json()["id"]]
    assert all(item["user_id"] != second_booking.json()["user_id"] for item in bookings)


def test_myb_04_booking_includes_event_details(client, db_session):
    _, headers = register_and_login(client)
    event = create_event(db_session)
    created = book(client, event.id, 1, headers)
    assert created.status_code == 201

    response = client.get(MY_BOOKINGS_URL, headers=headers)

    assert response.status_code == 200
    booking = response.json()[0]
    assert booking["event"]["id"] == str(event.id)
    assert booking["event"]["name"] == event.name
    assert booking["event"]["venue"] == event.venue


def test_myb_05_booking_includes_ticket_quantity(client, db_session):
    _, headers = register_and_login(client)
    event = create_event(db_session)
    created = book(client, event.id, 3, headers)
    assert created.status_code == 201

    response = client.get(MY_BOOKINGS_URL, headers=headers)

    assert response.status_code == 200
    assert response.json()[0]["tickets"] == 3


def test_myb_06_booking_includes_correct_total_price(client, db_session):
    _, headers = register_and_login(client)
    event = create_event(db_session, ticket_price=Decimal("12.50"))
    created = book(client, event.id, 3, headers)
    assert created.status_code == 201

    response = client.get(MY_BOOKINGS_URL, headers=headers)

    assert response.status_code == 200
    assert Decimal(response.json()[0]["total_price"]) == Decimal("37.50")


def test_myb_07_booking_includes_status(client, db_session):
    _, headers = register_and_login(client)
    event = create_event(db_session)
    created = book(client, event.id, 1, headers)
    assert created.status_code == 201

    response = client.get(MY_BOOKINGS_URL, headers=headers)

    assert response.status_code == 200
    assert response.json()[0]["status"] == "CONFIRMED"


def test_myb_08_booking_includes_correct_timestamp(client, db_session):
    _, headers = register_and_login(client)
    event = create_event(db_session)
    created = book(client, event.id, 1, headers)
    assert created.status_code == 201

    response = client.get(MY_BOOKINGS_URL, headers=headers)

    assert response.status_code == 200
    listed_booking = response.json()[0]
    assert listed_booking["booked_at"] == created.json()["booked_at"]
    assert datetime.fromisoformat(
        listed_booking["booked_at"].replace("Z", "+00:00")
    ).tzinfo is not None


def test_myb_09_get_bookings_without_authentication_returns_401(client):
    response = client.get(MY_BOOKINGS_URL)

    assert response.status_code == 401