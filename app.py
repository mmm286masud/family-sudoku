
import os
import secrets
import sqlite3

from datetime import timedelta

from flask import (
    Flask,
    render_template,
    request,
    redirect,
    url_for,
    session,
    flash
)

from flask_wtf.csrf import CSRFProtect

from werkzeug.security import (
    generate_password_hash,
    check_password_hash
)

from database import init_db, get_db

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

csrf = CSRFProtect(app)

init_db()


@app.route("/")
def home():
    return render_template("home.html")


@app.route("/register", methods=["GET", "POST"])
def register():

    if request.method == "POST":

        email = request.form.get("email", "").strip().lower()
        display_name = request.form.get("display_name", "").strip()
        password = request.form.get("password", "")

        if not email or "@" not in email or len(email) > 254:
            flash("Please enter a valid email address.")
            return redirect(url_for("register"))

        if not display_name or len(display_name) > 50:
            flash("Please enter a valid display name.")
            return redirect(url_for("register"))

        if len(password) < 8 or len(password) > 128:
            flash("Password must contain 8 to 128 characters.")
            return redirect(url_for("register"))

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
            return redirect(url_for("register"))

        finally:

            connection.close()

        flash("Account created successfully.")
        return redirect(url_for("login"))

    return render_template("register.html")


@app.route("/login", methods=["GET", "POST"])
def login():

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
            return redirect(url_for("login"))

        session.clear()

        session["user_id"] = user["id"]
        session["display_name"] = user["display_name"]
        session.permanent = True

        return redirect(url_for("dashboard"))

    return render_template("login.html")


@app.route("/dashboard")
def dashboard():

    if "user_id" not in session:

        flash("Please sign in first.")
        return redirect(url_for("login"))

    return render_template("dashboard.html")


@app.route("/logout", methods=["POST"])
def logout():

    session.clear()

    flash("You have been signed out.")

    return redirect(url_for("login"))


if __name__ == "__main__":
    app.run()
