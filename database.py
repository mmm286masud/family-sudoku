
import sqlite3
from pathlib import Path

DATABASE = Path(__file__).resolve().parent / "family_sudoku.db"


def get_db():
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def init_db():
    connection = get_db()

    connection.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            display_name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    connection.execute("""
        CREATE TABLE IF NOT EXISTS game_results (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            puzzle_id TEXT NOT NULL,
            difficulty TEXT NOT NULL,
            completion_time INTEGER NOT NULL,
            result TEXT NOT NULL,
            request_id TEXT NOT NULL,
            completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

            UNIQUE(user_id, request_id),

            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    """)

    connection.execute("""
        CREATE TABLE IF NOT EXISTS kazudoku_saves (
            user_id INTEGER NOT NULL REFERENCES users(id),
            level_id TEXT NOT NULL,
            level_version INTEGER NOT NULL,
            save_version INTEGER NOT NULL,
            placements TEXT NOT NULL,
            revision INTEGER NOT NULL,
            updated_at TEXT NOT NULL DEFAULT (STRFTIME('%Y-%m-%dT%H:%M:%fZ', 'now')),
            PRIMARY KEY (user_id, level_id, level_version)
        )
    """)

    connection.execute("""
        CREATE TABLE IF NOT EXISTS kazudoku_completions (
            user_id INTEGER NOT NULL REFERENCES users(id),
            level_id TEXT NOT NULL,
            level_version INTEGER NOT NULL,
            completed_at TEXT NOT NULL DEFAULT (STRFTIME('%Y-%m-%dT%H:%M:%fZ', 'now')),
            PRIMARY KEY (user_id, level_id, level_version)
        )
    """)

    connection.commit()
    connection.close()
