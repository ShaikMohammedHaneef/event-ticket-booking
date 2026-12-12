
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from app.models.event import Event

EVENTS_URL = "/api/events"
SEARCH_URL = "/api/events/search"


def insert_event(
    db_session,
    *,
    event_code="EVENT-001",
    name="Summer Festival",
    venue="Central Park",
    category="Music",
    starts_at=None,
    ticket_price=Decimal("25.00"),
    total_seats=100,
    available_seats=None,
):
    if starts_at is None:
        starts_at = datetime.now(timezone.utc) + timedelta(days=30)

    if available_seats is None:
        available_seats = total_seats

    event = Event(
        event_code=event_code,
        name=name,
        venue=venue,
        category=category,
        starts_at=starts_at,
        ticket_price=ticket_price,
        total_seats=total_seats,
        available_seats=available_seats,
    )

    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)
    return event


# Event listing

def test_evt_13_retrieve_all_upcoming_events(client, db_session):
    insert_event(db_session, event_code="EVENT-001", name="Summer Festival")
    insert_event(db_session, event_code="EVENT-002", name="Winter Concert")

    response = client.get(EVENTS_URL)

    assert response.status_code == 200
    assert {event["event_code"] for event in response.json()} == {
        "EVENT-001",
        "EVENT-002",
    }


def test_evt_14_retrieve_events_when_database_is_empty(client):
    response = client.get(EVENTS_URL)

    assert response.status_code == 200
    assert response.json() == []


def test_evt_20_retrieve_upcoming_events_excludes_past_events(
    client, db_session
):
    now = datetime.now(timezone.utc)

    insert_event(
        db_session,
        event_code="PAST-001",
        name="Past Event",
        starts_at=now - timedelta(days=1),
    )
    insert_event(
        db_session,
        event_code="FUTURE-001",
        name="Future Event",
        starts_at=now + timedelta(days=1),
    )

    response = client.get(EVENTS_URL)

    assert response.status_code == 200
    assert [event["name"] for event in response.json()] == ["Future Event"]


def test_evt_21_sold_out_event_has_zero_available_seats(client, db_session):
    insert_event(
        db_session,
        event_code="SOLD-OUT-001",
        name="Sold Out Event",
        total_seats=50,
        available_seats=0,
    )

    response = client.get(EVENTS_URL)

    assert response.status_code == 200

    sold_out = next(
        event
        for event in response.json()
        if event["event_code"] == "SOLD-OUT-001"
    )

    assert sold_out["available_seats"] == 0
    assert sold_out["total_seats"] == 50


def test_evt_deleted_events_are_excluded(client, db_session):
    event = insert_event(db_session, event_code="DELETED-001")
    event.is_deleted = True
    db_session.commit()

    response = client.get(EVENTS_URL)

    assert response.status_code == 200
    assert all(
        item["event_code"] != "DELETED-001"
        for item in response.json()
    )


def test_evt_events_are_ordered_by_start_date(client, db_session):
    now = datetime.now(timezone.utc)

    insert_event(
        db_session,
        event_code="LATER",
        name="Later Event",
        starts_at=now + timedelta(days=10),
    )
    insert_event(
        db_session,
        event_code="EARLIER",
        name="Earlier Event",
        starts_at=now + timedelta(days=2),
    )

    response = client.get(EVENTS_URL)

    assert response.status_code == 200
    assert [event["event_code"] for event in response.json()] == [
        "EARLIER",
        "LATER",
    ]


# Event search

def test_evt_15_search_events_by_title(client, db_session):
    insert_event(db_session, name="Summer Festival")
    insert_event(
        db_session,
        event_code="EVENT-002",
        name="Winter Concert",
    )

    response = client.get(SEARCH_URL, params={"name": "Summer Festival"})

    assert response.status_code == 200
    assert [event["name"] for event in response.json()] == ["Summer Festival"]


def test_evt_16_search_events_by_location(client, db_session):
    insert_event(db_session, venue="Central Park")
    insert_event(
        db_session,
        event_code="EVENT-002",
        venue="City Arena",
    )

    response = client.get(SEARCH_URL, params={"venue": "Central Park"})

    assert response.status_code == 200
    assert [event["venue"] for event in response.json()] == ["Central Park"]


def test_evt_17_search_events_with_partial_keyword(client, db_session):
    insert_event(db_session, name="Summer Festival")

    response = client.get(SEARCH_URL, params={"name": "Fest"})

    assert response.status_code == 200
    assert [event["name"] for event in response.json()] == ["Summer Festival"]


def test_evt_18_search_with_no_matching_keyword_returns_empty_list(
    client, db_session
):
    insert_event(db_session, name="Summer Festival")

    response = client.get(SEARCH_URL, params={"name": "nonexistent"})

    assert response.status_code == 200
    assert response.json() == []


def test_evt_19_search_is_case_insensitive(client, db_session):
    insert_event(db_session, name="Summer Festival")

    response = client.get(
        SEARCH_URL,
        params={"name": "sUmMeR fEsTiVaL"},
    )

    assert response.status_code == 200
    assert [event["name"] for event in response.json()] == ["Summer Festival"]


def test_evt_search_events_by_category(client, db_session):
    insert_event(db_session, category="Music")
    insert_event(
        db_session,
        event_code="EVENT-002",
        category="Sports",
    )

    response = client.get(SEARCH_URL, params={"category": "Music"})

    assert response.status_code == 200
    assert [event["category"] for event in response.json()] == ["Music"]


def test_evt_search_events_by_date_range(client, db_session):
    now = datetime.now(timezone.utc)

    insert_event(
        db_session,
        event_code="EVENT-001",
        name="January Event",
        starts_at=now + timedelta(days=5),
    )
    insert_event(
        db_session,
        event_code="EVENT-002",
        name="February Event",
        starts_at=now + timedelta(days=20),
    )

    response = client.get(
        SEARCH_URL,
        params={
            "start_date": (now + timedelta(days=3)).isoformat(),
            "end_date": (now + timedelta(days=10)).isoformat(),
        },
    )

    assert response.status_code == 200
    assert [event["name"] for event in response.json()] == ["January Event"]


def test_evt_search_events_by_price_range(client, db_session):
    insert_event(
        db_session,
        event_code="EVENT-001",
        name="Affordable Event",
        ticket_price=Decimal("20.00"),
    )
    insert_event(
        db_session,
        event_code="EVENT-002",
        name="Premium Event",
        ticket_price=Decimal("100.00"),
    )

    response = client.get(
        SEARCH_URL,
        params={
            "min_price": 10,
            "max_price": 50,
        },
    )

    assert response.status_code == 200
    assert [event["name"] for event in response.json()] == [
        "Affordable Event"
    ]
