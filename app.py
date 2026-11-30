
import os
import secrets

from datetime import timedelta
from flask import Flask
from flask_wtf.csrf import CSRFProtect
from database import init_db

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
    return "Family Sudoku server is running!"


if __name__ == "__main__":
    app.run()
