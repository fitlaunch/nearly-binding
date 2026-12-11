import sqlite3

from backend import db


def test_reset_db_replaces_existing_database(tmp_path):
    path = tmp_path / "app.db"
    with sqlite3.connect(path) as conn:
        conn.execute("CREATE TABLE leftover (id INTEGER)")
    conn.close()

    db.reset_db(path)

    with db.connect(path) as conn:
        tables = conn.execute("SELECT name FROM sqlite_master WHERE type = 'table'").fetchall()
    conn.close()
    assert path.exists()
    assert "leftover" not in [row["name"] for row in tables]
