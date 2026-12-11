import base64
import json
from datetime import datetime, timedelta, timezone

import pytest

REGISTER_URL = "/api/auth/register"
LOGIN_URL = "/api/auth/login"
ME_URL = "/api/auth/me"

EMAIL = "alex@example.com"
PASSWORD = "StrongPass123!"


def create_registered_user(client):
    response = client.post(
        REGISTER_URL,
        json={
            "full_name": "Alex Example",
            "email": EMAIL,
            "password": PASSWORD,
        },
    )
    assert response.status_code == 201
    return response.json()


def decode_jwt_payload(token):
    parts = token.split(".")
    assert len(parts) == 3, "Expected a three-part JWT"

    encoded_payload = parts[1]
    padding = "=" * (-len(encoded_payload) % 4)
    return json.loads(base64.urlsafe_b64decode(encoded_payload + padding))


def test_auth_09_login_with_valid_credentials_returns_jwt(client):
    create_registered_user(client)

    response = client.post(
        LOGIN_URL,
        json={"email": EMAIL, "password": PASSWORD},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["access_token"]
    assert body["token_type"] == "bearer"


def test_auth_10_login_with_incorrect_password_returns_401(client):
    create_registered_user(client)

    response = client.post(
        LOGIN_URL,
        json={"email": EMAIL, "password": "WrongPass123!"},
    )

    assert response.status_code == 401


def test_auth_11_login_with_unregistered_email_returns_401(client):
    response = client.post(
        LOGIN_URL,
        json={"email": "unknown@example.com", "password": PASSWORD},
    )

    assert response.status_code == 401


@pytest.mark.parametrize(
    "credentials",
    [
        {"password": PASSWORD},
        {"email": EMAIL},
    ],
)
def test_auth_12_login_with_missing_credentials_returns_422(client, credentials):
    response = client.post(LOGIN_URL, json=credentials)

    assert response.status_code == 422


def test_auth_13_jwt_contains_registered_user_identity(client):
    user = create_registered_user(client)

    response = client.post(
        LOGIN_URL,
        json={"email": EMAIL, "password": PASSWORD},
    )

    assert response.status_code == 200
    body = response.json()
    payload = decode_jwt_payload(body["access_token"])

    assert payload["sub"] == user["id"]
    assert payload["exp"] > datetime.now(timezone.utc).timestamp()


def test_auth_14_protected_endpoint_without_token_returns_401(client):
    response = client.get(ME_URL)

    assert response.status_code == 401


def test_auth_15_protected_endpoint_with_invalid_token_returns_401(client):
    response = client.get(
        ME_URL,
        headers={"Authorization": "Bearer not-a-valid-token"},
    )

    assert response.status_code == 401


def test_auth_16_protected_endpoint_with_expired_token_returns_401(client):
    from app.core.security import create_access_token

    user = create_registered_user(client)
    expired_token = create_access_token(
        {"sub": user["id"]},
        expires_delta=timedelta(seconds=-1),
    )

    response = client.get(
        ME_URL,
        headers={"Authorization": f"Bearer {expired_token}"},
    )

    assert response.status_code == 401