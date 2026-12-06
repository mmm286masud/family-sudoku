
from game import PUZZLE, validate_solution
from database import get_db


def test_correct_solution(solution):

    assert validate_solution(solution) is True


def test_incomplete_puzzle():

    assert validate_solution(PUZZLE) is False


def test_incorrect_solution(solution):

    solution[0][2] = 9

    assert validate_solution(solution) is False


def test_original_clue_modified(solution):

    solution[0][0] = 1

    assert validate_solution(solution) is False


def test_invalid_board_size():

    assert validate_solution([[1, 2, 3]]) is False


def test_invalid_character(solution):

    solution[0][2] = 10

    assert validate_solution(solution) is False


def test_invalid_data_type():

    assert validate_solution("invalid") is False


def test_game_page(client, register, login):

    register(client)
    login(client)

    response = client.get("/play")

    assert response.status_code == 200
    assert b"Family Sudoku" in response.data


def test_save_completed_game(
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
    assert response.json["success"] is True

    connection = get_db()

    result = connection.execute(
        "SELECT * FROM game_results"
    ).fetchone()

    connection.close()

    assert result is not None
    assert result["result"] == "Completed"


def test_reject_incorrect_game(
    client,
    register,
    login,
    solution
):

    register(client)
    login(client)

    client.get("/play")

    solution[0][2] = 1

    response = client.post(
        "/check-solution",
        json={"board": solution}
    )

    assert response.status_code == 400
    assert response.json["success"] is False

    connection = get_db()

    count = connection.execute(
        "SELECT COUNT(*) FROM game_results"
    ).fetchone()[0]

    connection.close()

    assert count == 0
