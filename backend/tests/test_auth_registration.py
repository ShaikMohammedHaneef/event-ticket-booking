# backend/tests/test_auth_registration.py

from uuid import UUID

import pytest

from app.models.user import User

REGISTER_URL = "api/auth/register"


def valid_registration(**overrides):
    data = {
        "full_name": "Alex Example",
        "email": "alex@example.com",
        "password": "StrongPass123!",
    }
    data.update(overrides)
    return data


def test_register_with_valid_details_returns_created(client):
    response = client.post(REGISTER_URL, json=valid_registration())

    assert response.status_code == 201


def test_register_with_existing_email_returns_conflict(client):
    payload = valid_registration()
    first_response = client.post(REGISTER_URL, json=payload)
    assert first_response.status_code == 201

    response = client.post(
        REGISTER_URL,
        json=valid_registration(name="Another Person"),
    )

    assert response.status_code == 409


def test_register_with_invalid_email_returns_validation_error(client):
    response = client.post(
        REGISTER_URL,
        json=valid_registration(email="not-an-email"),
    )

    assert response.status_code == 422


@pytest.mark.parametrize(
    "missing_field",
    ["full_name", "email", "password"],
)
def test_register_with_missing_required_field_returns_validation_error(
    client, missing_field
):
    payload = valid_registration()
    del payload[missing_field]

    response = client.post(REGISTER_URL, json=payload)

    assert response.status_code == 422


def test_register_with_empty_password_returns_validation_error(client):
    response = client.post(
        REGISTER_URL,
        json=valid_registration(password=""),
    )

    assert response.status_code == 422


def test_register_with_password_missing_policy_requirements_returns_validation_error(
    client,
):
    # The policy requires at least 8 characters, uppercase, lowercase, and a number.
    response = client.post(
        REGISTER_URL,
        json=valid_registration(password="Abc123"),
    )

    assert response.status_code == 422


def test_password_is_hashed_in_database(client, db_session):
    password = "StrongPass123!"
    response = client.post(
        REGISTER_URL,
        json=valid_registration(password=password),
    )

    assert response.status_code == 201
    user_id = UUID(response.json()["id"])
    user = db_session.get(User, user_id)

    assert user is not None
    assert user.password_hash != password


def test_new_user_receives_default_user_role(client):
    response = client.post(REGISTER_URL, json=valid_registration())

    assert response.status_code == 201
    assert response.json()["role"] == "USER"