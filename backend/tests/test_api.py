
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.main import app as fastapi_app
from app.services.booking_service import BookingService
from tests.test_book_tickets import register_and_login, create_event


def test_api_01_health_check(client):
    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_api_02_invalid_route_returns_404(client):
    response = client.get("/api/invalid-route")

    assert response.status_code == 404


def test_api_03_unsupported_method_returns_405(client):
    response = client.patch("/api/events")

    assert response.status_code == 405


def test_api_04_malformed_json_returns_422(client):
    response = client.post(
        "/api/auth/register",
        content='{"full_name": "Test User", "email": ',
        headers={"Content-Type": "application/json"},
    )

    assert response.status_code == 422


def test_api_05_nonexistent_booking_returns_404(client):
    _, headers = register_and_login(
        client, email="api05@example.com"
    )

    response = client.post(
        f"/api/bookings/{uuid4()}/cancel",
        headers=headers,
    )

    assert response.status_code == 404


def test_api_06_business_rule_violation_returns_error(
    client, db_session
):
    _, headers = register_and_login(
        client, email="api06@example.com"
    )

    event = create_event(db_session, available_seats=0)

    response = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 1},
        headers=headers,
    )

    assert response.status_code == 409


def test_api_07_unexpected_server_error_returns_500(
    client, monkeypatch
):
    _, headers = register_and_login(
        client, email="api07@example.com"
    )

    def raise_unexpected_error(*args, **kwargs):
        raise RuntimeError("Internal test failure")

    monkeypatch.setattr(
        BookingService,
        "get_my_bookings",
        staticmethod(raise_unexpected_error),
    )

    test_client = TestClient(
        fastapi_app,
        raise_server_exceptions=False,
    )

    response = test_client.get(
        "/api/bookings/me",
        headers=headers,
    )

    assert response.status_code == 500


def test_api_08_error_response_has_consistent_structure(client):
    response = client.get("/api/invalid-route")

    assert response.status_code == 404
    assert isinstance(response.json(), dict)
    assert "detail" in response.json()


# API-09: Internal errors do not expose implementation details
def test_api_09_internal_error_does_not_expose_details(
    client, monkeypatch
):
    _, headers = register_and_login(
        client, email="api09@example.com"
    )

    def raise_unexpected_error(*args, **kwargs):
        raise RuntimeError("Sensitive internal implementation detail")

    monkeypatch.setattr(
        BookingService,
        "get_my_bookings",
        staticmethod(raise_unexpected_error),
    )

    test_client = TestClient(
        fastapi_app,
        raise_server_exceptions=False,
    )

    response = test_client.get(
        "/api/bookings/me",
        headers=headers,
    )

    assert response.status_code == 500
    assert "Sensitive internal implementation detail" not in response.text
    assert "Traceback" not in response.text
