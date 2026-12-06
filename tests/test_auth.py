
from database import get_db
from werkzeug.security import check_password_hash


def test_registration(client, register):

    response = register(client)

    assert b"Account created successfully" in response.data


def test_password_is_hashed(client, register):

    register(client)

    connection = get_db()

    user = connection.execute(
        "SELECT * FROM users"
    ).fetchone()

    connection.close()

    assert user["password_hash"] != "Password123"

    assert check_password_hash(
        user["password_hash"],
        "Password123"
    )


def test_duplicate_registration(client, register):

    register(client)

    response = register(client)

    assert b"Unable to register" in response.data


def test_correct_login(client, register, login):

    register(client)

    response = login(client)

    assert b"Welcome, Test Player" in response.data


def test_wrong_password(client, register, login):

    register(client)

    response = login(
        client,
        password="WrongPassword"
    )

    assert b"Incorrect email or password" in response.data

    with client.session_transaction() as session:

        assert "user_id" not in session


def test_logout(client, register, login):

    register(client)
    login(client)

    client.post("/logout")

    with client.session_transaction() as session:

        assert "user_id" not in session


def test_update_display_name(client, register, login):

    register(client)
    login(client)

    response = client.post(
        "/update-profile",
        data={"display_name": "Updated Player"},
        follow_redirects=True
    )

    assert b"Display name updated successfully" in response.data

    response = client.get("/dashboard")

    assert b"Updated Player" in response.data


def test_change_password(client, register, login):

    register(client)
    login(client)

    response = client.post(
        "/change-password",
        data={
            "current_password": "Password123",
            "new_password": "NewPassword123",
            "confirm_password": "NewPassword123"
        },
        follow_redirects=True
    )

    assert b"Password changed successfully" in response.data

    response = login(
        client,
        password="Password123"
    )

    assert b"Incorrect email or password" in response.data

    response = login(
        client,
        password="NewPassword123"
    )

    assert b"Welcome, Test Player" in response.data


def test_wrong_current_password(
    client,
    register,
    login
):

    register(client)
    login(client)

    response = client.post(
        "/change-password",
        data={
            "current_password": "WrongPassword",
            "new_password": "NewPassword123",
            "confirm_password": "NewPassword123"
        },
        follow_redirects=True
    )

    assert b"Current password is incorrect" in response.data


def test_short_password(client, register):

    response = register(
        client,
        password="123"
    )

    assert b"Password must contain" in response.data
