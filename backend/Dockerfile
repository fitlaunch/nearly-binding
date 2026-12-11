FROM ghcr.io/astral-sh/uv:python3.15-trixie-slim

WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy

# Dependencies first, so code changes don't reinstall them.
COPY pyproject.toml uv.lock .python-version ./
RUN uv sync --locked --no-dev --no-install-project

COPY src ./src
RUN uv sync --locked --no-dev

ENV PATH="/app/.venv/bin:$PATH"
EXPOSE 8000

# The app deletes and recreates the SQLite database at every start.
CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
