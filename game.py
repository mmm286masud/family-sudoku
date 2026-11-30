
PUZZLE_ID = "demo-001"
DIFFICULTY = "Demo - Very Easy"

PUZZLE = [
    [5, 3, 0, 6, 7, 8, 9, 1, 2],
    [6, 7, 2, 1, 9, 5, 3, 4, 8],
    [1, 9, 8, 3, 0, 2, 5, 6, 7],
    [8, 5, 9, 7, 6, 1, 4, 2, 3],
    [4, 2, 6, 8, 5, 3, 0, 9, 1],
    [7, 1, 3, 9, 2, 4, 8, 5, 6],
    [9, 0, 1, 5, 3, 7, 2, 8, 4],
    [2, 8, 7, 4, 1, 9, 6, 3, 5],
    [3, 4, 5, 2, 8, 6, 1, 7, 0]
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

    # Protect original clues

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
