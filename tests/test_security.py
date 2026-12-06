
from datetime import timedelta
import pytest

from database import get_db


@pytest.mark.parametrize(
    "path",
    [
        "/dashboard",
        "/play",
        "/history",
        "/settings"
    ]
)
def test_protected_pages(client, path):

    response = client.get(path)

    assert response.status_code == 302
    assert "/login" in response.location


def test_unauthorized_save(client, solution):

    response = client.post(
        "/check-solution",
        json={"board": solution}
    )

    assert response.status_code == 401


def test_duplicate_save(
    client,
    register,
    login,
    solution
):

    register(client)
    login(client)

    client.get("/play")

    first_response = client.post(
        "/check-solution",
        json={"board": solution}
    )

    second_response = client.post(
        "/check-solution",
        json={"board": solution}
    )

    assert first_response.status_code == 200
    assert second_response.status_code == 200

    assert "already been saved" in (
        second_response.json["message"]
    )

    connection = get_db()

    count = connection.execute(
        "SELECT COUNT(*) FROM game_results"
    ).fetchone()[0]

    connection.close()

    assert count == 1


def test_second_user_cannot_access_history(
    client,
    register,
    login,
    solution
):

    register(client)
    login(client)

    client.get("/play")

    response = client.post(
        "/check-solution",
        json={"board": solution}
    )

    assert response.status_code == 200

    response = client.get("/history")

    assert b"Demo - Very Easy" in response.data

    client.post("/logout")

    register(
        client,
        email="second@example.com",
        name="Second Player"
    )

    login(
        client,
        email="second@example.com"
    )

    response = client.get("/history")

    assert b"No completed games yet" in response.data

    assert b"Demo - Very Easy" not in response.data

    client.post("/logout")

    login(client)

    response = client.get("/history")

    assert b"Demo - Very Easy" in response.data


def test_expired_session(
    client,
    register,
    login,
    solution,
    monkeypatch
):

    register(client)
    login(client)

    client.get("/play")

    monkeypatch.setitem(
        client.application.config,
        "PERMANENT_SESSION_LIFETIME",
        timedelta(seconds=-1)
    )

    response = client.get("/dashboard")

    assert response.status_code == 302
    assert "/login" in response.location

    response = client.post(
        "/check-solution",
        json={"board": solution}
    )

    assert response.status_code == 401


def test_sql_injection(client, register, login):

    register(client)

    response = login(
        client,
        email="' OR 1=1 --",
        password="Password123"
    )

    assert b"Incorrect email or password" in response.data


def test_csrf_protection(
    client,
    register,
    login,
    solution,
    monkeypatch
):

    register(client)
    login(client)

    client.get("/play")

    monkeypatch.setitem(
        client.application.config,
        "WTF_CSRF_ENABLED",
        True
    )

    response = client.post(
        "/check-solution",
        json={"board": solution}
    )

    assert response.status_code == 400
