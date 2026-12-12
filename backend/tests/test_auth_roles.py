# tests/test_auth_roles.py

import pytest

from app.core.security import hash_password
from app.models.user import User

REGISTER_URL = "/api/auth/register"
LOGIN_URL = "/api/auth/login"
USER_ENDPOINT = "/api/users/me"
ADMIN_ENDPOINT = "/api/admin/dashboard"
EMAIL = "alex@example.com"
PASSWORD = "StrongPass123!"


def register_user(client, email=EMAIL):
    response = client.post(
        REGISTER_URL,
        json={
            "full_name": "Alex Example",
            "email": email,
            "password": PASSWORD,
        },
    )
    assert response.status_code == 201
    return response.json()


def login(client, email):
    response = client.post(
        LOGIN_URL,
        json={"email": email, "password": PASSWORD},
    )
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def create_admin(db_session, email="admin@example.com"):
    admin = User(
        full_name="Admin Example",
        email=email,
        password_hash=hash_password(PASSWORD),
        role="ADMIN",
    )
    db_session.add(admin)
    db_session.commit()
    return admin


def test_auth_17_user_can_access_user_endpoint(client):
    register_user(client)
    headers = login(client, EMAIL)

    response = client.get(USER_ENDPOINT, headers=headers)

    assert response.status_code == 200


def test_auth_18_user_cannot_access_admin_endpoint(client):
    register_user(client)
    headers = login(client, EMAIL)

    response = client.get(ADMIN_ENDPOINT, headers=headers)

    assert response.status_code == 403


def test_auth_19_admin_can_access_admin_endpoint(client, db_session):
    create_admin(db_session)
    headers = login(client, "admin@example.com")

    response = client.get(ADMIN_ENDPOINT, headers=headers)

    assert response.status_code == 200


@pytest.mark.parametrize("endpoint", [USER_ENDPOINT, ADMIN_ENDPOINT])
def test_auth_20_unauthenticated_user_cannot_access_protected_endpoint(
    client, endpoint
):
    response = client.get(endpoint)

    assert response.status_code == 401