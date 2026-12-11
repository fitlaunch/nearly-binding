"""SQLite database, rebuilt from scratch at every startup.

Nothing survives a restart. TODO: choose persistent storage before real users sign up.
"""

import os
import sqlite3
from contextlib import closing
from pathlib import Path

SCHEMA = Path(__file__).with_name("schema.sql")


def db_path() -> Path:
    """Database file location; set DATABASE_PATH to override."""
    return Path(os.environ.get("DATABASE_PATH", "data/app.db"))


def reset_db(path: Path) -> None:
    """Delete any existing database and create a fresh one from schema.sql."""
    path.unlink(missing_ok=True)
    path.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(path)) as conn:
        conn.executescript(SCHEMA.read_text(encoding="utf-8"))


def connect(path: Path) -> sqlite3.Connection:
    """Open a connection that returns rows as dict-like objects."""
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    return conn
