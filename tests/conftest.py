
import pytest
import database

@pytest.fixture
def client(tmp_path, monkeypatch):

    monkeypatch.setattr(
        database,
        "DATABASE",
        tmp_path / "test.db"
    )

    # Import after redirecting init_db(), which runs during app startup.
    from app import app

    database.init_db()

    monkeypatch.setitem(
        app.config,
        "TESTING",
        True
    )

    monkeypatch.setitem(
        app.config,
        "WTF_CSRF_ENABLED",
        False
    )

    monkeypatch.setitem(
        app.config,
        "SESSION_COOKIE_SECURE",
        False
    )

    with app.test_client() as client:
        yield client


@pytest.fixture
def register():

    def create_account(
        client,
        email="player@example.com",
        name="Test Player",
        password="Password123"
    ):

        return client.post(
            "/register",
            data={
                "email": email,
                "display_name": name,
                "password": password
            },
            follow_redirects=True
        )

    return create_account


@pytest.fixture
def login():

    def sign_in(
        client,
        email="player@example.com",
        password="Password123"
    ):

        return client.post(
            "/login",
            data={
                "email": email,
                "password": password
            },
            follow_redirects=True
        )

    return sign_in


@pytest.fixture
def solution():

    return [
        [5, 3, 4, 6, 7, 8, 9, 1, 2],
        [6, 7, 2, 1, 9, 5, 3, 4, 8],
        [1, 9, 8, 3, 4, 2, 5, 6, 7],
        [8, 5, 9, 7, 6, 1, 4, 2, 3],
        [4, 2, 6, 8, 5, 3, 7, 9, 1],
        [7, 1, 3, 9, 2, 4, 8, 5, 6],
        [9, 6, 1, 5, 3, 7, 2, 8, 4],
        [2, 8, 7, 4, 1, 9, 6, 3, 5],
        [3, 4, 5, 2, 8, 6, 1, 7, 9]
    ]
