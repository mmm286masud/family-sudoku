
PUZZLE_ID = "easy-001"
DIFFICULTY = "Easy"

PUZZLE = [
    [5, 3, 0, 0, 7, 0, 0, 0, 0],
    [6, 0, 0, 1, 9, 5, 0, 0, 0],
    [0, 9, 8, 0, 0, 0, 0, 6, 0],
    [8, 0, 0, 0, 6, 0, 0, 0, 3],
    [4, 0, 0, 8, 0, 3, 0, 0, 1],
    [7, 0, 0, 0, 2, 0, 0, 0, 6],
    [0, 6, 0, 0, 0, 0, 2, 8, 0],
    [0, 0, 0, 4, 1, 9, 0, 0, 5],
    [0, 0, 0, 0, 8, 0, 0, 7, 9]
]

CHARACTERS = {
    0: "",
    1: "👴",
    2: "👵",
    3: "👨",
    4: "👩",
    5: "👦",
    6: "👧",
    7: "🧒",
    8: "👶",
    9: "🐶"
}

CHARACTER_NAMES = {
    0: "Empty",
    1: "Grandpa",
    2: "Grandma",
    3: "Dad",
    4: "Mom",
    5: "Older Brother",
    6: "Older Sister",
    7: "Little Brother",
    8: "Baby",
    9: "Family Dog"
}


def validate_solution(board):

    if not isinstance(board, list) or len(board) != 9:
        return False

    for row in board:
        if not isinstance(row, list) or len(row) != 9:
            return False

        for value in row:
            if type(value) is not int or value not in range(1, 10):
                return False

    expected = set(range(1, 10))

    for row in range(9):
        for col in range(9):

            if PUZZLE[row][col] != 0:

                if board[row][col] != PUZZLE[row][col]:
                    return False

    # Check rows

    for row in board:
        if set(row) != expected:
            return False

    # Check columns

    for col in range(9):

        column = [board[row][col] for row in range(9)]

        if set(column) != expected:
            return False

    # Check 3 by 3 regions

    for start_row in range(0, 9, 3):
        for start_col in range(0, 9, 3):

            region = []

            for row in range(start_row, start_row + 3):
                for col in range(start_col, start_col + 3):

                    region.append(board[row][col])

            if set(region) != expected:
                return False

    return True
