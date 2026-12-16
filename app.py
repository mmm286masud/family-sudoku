
import os
import secrets
import sqlite3
import time

from datetime import timedelta

from flask import (
    Flask,
    abort,
    render_template,
    request,
    redirect,
    url_for,
    session,
    flash,
    jsonify
)

from flask_wtf.csrf import CSRFProtect

from werkzeug.security import (
    generate_password_hash,
    check_password_hash
)

from database import init_db, get_db
from kazudoku import dashboard_progress, kazudoku

from game import (
    LEVELS,
    CHARACTERS,
    CHARACTER_NAMES,
    validate_solution
)

app = Flask(__name__)

app.config["SECRET_KEY"] = (
    os.environ.get("SECRET_KEY") or secrets.token_hex(32)
)

app.config["PERMANENT_SESSION_LIFETIME"] = timedelta(minutes=30)
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = (
    os.environ.get("PRODUCTION") == "1"
)

# Kazudoku's public edition is guest-only pending account lifecycle review.
app.config["KAZUDOKU_ACCOUNTS_ENABLED"] = os.environ.get("PRODUCTION") != "1"

@app.before_request
def limit_kazudoku_save_body():
    if request.endpoint == "kazudoku.save":
        request.max_content_length = 4096
        if request.content_length is not None and request.content_length > request.max_content_length:
            abort(413)


csrf = CSRFProtect(app)
app.register_blueprint(kazudoku)

init_db()


def requested_game():
    destination = request.args.get("next")
    return destination if destination in {"play", "kazudoku"} else None


@app.route("/")
def home():
    return render_template("home.html")


@app.route("/register", methods=["GET", "POST"])
def register():

    game_next = requested_game()

    if request.method == "POST":

        email = request.form.get("email", "").strip().lower()
        display_name = request.form.get("display_name", "").strip()
        password = request.form.get("password", "")

        if not email or "@" not in email or len(email) > 254:
            flash("Please enter a valid email address.")
            return redirect(url_for("register", next=game_next))

        if not display_name or len(display_name) > 50:
            flash("Please enter a valid display name.")
            return redirect(url_for("register", next=game_next))

        if len(password) < 8 or len(password) > 128:
            flash("Password must contain 8 to 128 characters.")
            return redirect(url_for("register", next=game_next))

        password_hash = generate_password_hash(password)

        connection = get_db()

        try:

            connection.execute("""
                INSERT INTO users
                (email, display_name, password_hash)
                VALUES (?, ?, ?)
            """, (email, display_name, password_hash))

            connection.commit()

        except sqlite3.IntegrityError:

            flash("Unable to register with this email.")
            return redirect(url_for("register", next=game_next))

        finally:

            connection.close()

        flash("Account created successfully.")
        return redirect(url_for("login", next=game_next))

    return render_template("register.html", game_next=game_next)


@app.route("/login", methods=["GET", "POST"])
def login():

    game_next = requested_game()

    if request.method == "POST":

        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")

        connection = get_db()

        user = connection.execute("""
            SELECT * FROM users WHERE email = ?
        """, (email,)).fetchone()

        connection.close()

        if user is None or not check_password_hash(
            user["password_hash"], password
        ):

            flash("Incorrect email or password.")
            return redirect(url_for("login", next=game_next))

        session.clear()

        session["user_id"] = user["id"]
        session["display_name"] = user["display_name"]
        session.permanent = True

        target = {"play": "play", "kazudoku": "kazudoku.play"}.get(game_next, "dashboard")
        return redirect(url_for(target))

    return render_template("login.html", game_next=game_next)


def level_progress(user_id):
    connection = get_db()
    try:
        rows = connection.execute("""
            SELECT DISTINCT puzzle_id FROM game_results
            WHERE user_id = ? AND result = 'Completed'
        """, (user_id,)).fetchall()
    finally:
        connection.close()

    completed = {row["puzzle_id"] for row in rows}
    unlocked = next(
        (number for number, level in enumerate(LEVELS, 1)
         if level.puzzle_id not in completed),
        len(LEVELS)
    )
    return completed, unlocked


@app.route("/dashboard")
def dashboard():

    if "user_id" not in session:

        flash("Please sign in first.")
        return redirect(url_for("login"))

    completed, unlocked = level_progress(session["user_id"])
    return render_template(
        "dashboard.html",
        levels=LEVELS,
        completed_levels=completed,
        kazudoku_chapters=(dashboard_progress(session["user_id"])
                           if app.config["KAZUDOKU_ACCOUNTS_ENABLED"] else None),
        unlocked_level=unlocked
    )


@app.route("/play")
def play():

    if "user_id" not in session:

        flash("Please sign in first.")
        return redirect(url_for("login"))

    _, unlocked = level_progress(session["user_id"])
    level_number = request.args.get("level", default=unlocked, type=int)
    if "level" in request.args and request.args.get("level", type=int) is None:
        abort(404)
    if not 1 <= level_number <= len(LEVELS):
        abort(404)
    if level_number > unlocked:
        return redirect(url_for("play", level=unlocked))

    level = LEVELS[level_number - 1]
    session["game_level"] = level_number
    session["game_started_at"] = time.time()
    session["game_request_id"] = secrets.token_hex(16)

    return render_template(
        "game.html",
        puzzle=level.puzzle,
        characters=CHARACTERS,
        character_names=CHARACTER_NAMES,
        difficulty="Tutorial" if level_number == 1 else level.difficulty,
        level_number=level_number,
        level_count=len(LEVELS),
        attempt_id=session["game_request_id"]
    )


@app.route("/check-solution", methods=["POST"])
def check_solution():

    if "user_id" not in session:

        return jsonify({
            "success": False,
            "message": "Please sign in again."
        }), 401

    data = request.get_json(silent=True)

    if not isinstance(data, dict):

        return jsonify({
            "success": False,
            "message": "Invalid request."
        }), 400

    started_at = session.get("game_started_at")
    request_id = session.get("game_request_id")
    level_number = session.get("game_level", 1)

    if started_at is None or request_id is None:
        return jsonify({
            "success": False,
            "message": "Start a new game first."
        }), 400

    if data.get("attempt_id", request_id) != request_id:
        return jsonify({
            "success": False,
            "message": "This board is no longer active. Reopen it from the dashboard."
        }), 409

    level = LEVELS[level_number - 1]
    if not validate_solution(data.get("board"), level.puzzle):
        return jsonify({
            "success": False,
            "message": "The puzzle is not solved correctly."
        }), 400

    completion_time = max(
        0,
        int(time.time() - started_at)
    )

    connection = get_db()

    try:

        cursor = connection.execute("""
            INSERT INTO game_results (
                user_id,
                puzzle_id,
                difficulty,
                completion_time,
                result,
                request_id
            )
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id, request_id) DO NOTHING
        """, (
            session["user_id"],
            level.puzzle_id,
            level.difficulty,
            completion_time,
            "Completed",
            request_id
        ))

        connection.commit()

        already_saved = cursor.rowcount == 0

    finally:

        connection.close()

    if already_saved:

        return jsonify({
            "success": True,
            "message": "This game result has already been saved."
        })

    return jsonify({
        "success": True,
        "message": (
            f"Congratulations! You completed all {len(LEVELS)} levels."
            if level_number == len(LEVELS)
            else "Level complete! Your result has been saved."
        )
    })


@app.route("/history")
def history():

    if "user_id" not in session:

        flash("Please sign in first.")
        return redirect(url_for("login"))

    connection = get_db()

    try:

        results = connection.execute("""
            SELECT
                puzzle_id,
                difficulty,
                completion_time,
                result,
                completed_at
            FROM game_results
            WHERE user_id = ?
            ORDER BY completed_at DESC, id DESC
        """, (session["user_id"],)).fetchall()

    finally:

        connection.close()

    best_time = min(
        (row["completion_time"] for row in results),
        default=None
    )

    return render_template(
        "history.html",
        results=results,
        total_games=len(results),
        best_time=best_time
    )


@app.route("/settings")
def settings():

    if "user_id" not in session:

        flash("Please sign in first.")
        return redirect(url_for("login"))

    connection = get_db()

    try:

        user = connection.execute("""
            SELECT id, email, display_name
            FROM users
            WHERE id = ?
        """, (session["user_id"],)).fetchone()

    finally:

        connection.close()

    if user is None:

        session.clear()

        return redirect(url_for("login"))

    return render_template(
        "settings.html",
        user=user
    )


@app.route("/update-profile", methods=["POST"])
def update_profile():

    if "user_id" not in session:

        return redirect(url_for("login"))

    display_name = request.form.get(
        "display_name", ""
    ).strip()

    if not display_name or len(display_name) > 50:

        flash("Display name must contain 1 to 50 characters.")

        return redirect(url_for("settings"))

    connection = get_db()

    try:

        cursor = connection.execute("""
            UPDATE users
            SET display_name = ?
            WHERE id = ?
        """, (
            display_name,
            session["user_id"]
        ))

        connection.commit()

        if cursor.rowcount == 0:

            session.clear()

            return redirect(url_for("login"))

    finally:

        connection.close()

    session["display_name"] = display_name

    flash("Display name updated successfully.")

    return redirect(url_for("settings"))


@app.route("/change-password", methods=["POST"])
def change_password():

    if "user_id" not in session:

        return redirect(url_for("login"))

    current_password = request.form.get(
        "current_password", ""
    )

    new_password = request.form.get(
        "new_password", ""
    )

    confirm_password = request.form.get(
        "confirm_password", ""
    )

    if len(new_password) < 8 or len(new_password) > 128:

        flash("Password must contain 8 to 128 characters.")

        return redirect(url_for("settings"))

    if new_password != confirm_password:

        flash("New passwords do not match.")

        return redirect(url_for("settings"))

    if current_password == new_password:

        flash("Choose a different new password.")

        return redirect(url_for("settings"))

    connection = get_db()

    try:

        user = connection.execute("""
            SELECT password_hash
            FROM users
            WHERE id = ?
        """, (session["user_id"],)).fetchone()

        if user is None:

            session.clear()

            return redirect(url_for("login"))

        if not check_password_hash(
            user["password_hash"],
            current_password
        ):

            flash("Current password is incorrect.")

            return redirect(url_for("settings"))

        new_password_hash = generate_password_hash(
            new_password
        )

        connection.execute("""
            UPDATE users
            SET password_hash = ?
            WHERE id = ?
        """, (
            new_password_hash,
            session["user_id"]
        ))

        connection.commit()

    finally:

        connection.close()

    session.clear()

    flash("Password changed successfully. Please sign in again.")

    return redirect(url_for("login"))


@app.route("/logout", methods=["POST"])
def logout():

    session.clear()

    flash("You have been signed out.")

    if requested_game() == "kazudoku":
        return redirect(url_for("kazudoku.play"))
    return redirect(url_for("login"))


if __name__ == "__main__":
    app.run()
