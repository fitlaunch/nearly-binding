"""FastAPI app: rebuilds the database at startup and reports health."""

import sqlite3
from contextlib import asynccontextmanager, closing

from fastapi import FastAPI, HTTPException

from backend import db


@asynccontextmanager
async def lifespan(app: FastAPI):
    db.reset_db(db.db_path())
    yield


app = FastAPI(title="Nearly Binding API", lifespan=lifespan)


@app.get("/health")
def health() -> dict[str, str]:
    """Confirm the app is up and the database answers a query."""
    try:
        with closing(db.connect(db.db_path())) as conn:
            conn.execute("SELECT 1")
    except sqlite3.Error as exc:
        raise HTTPException(status_code=503, detail="Database unavailable") from exc
    return {"status": "ok", "database": "ok"}
