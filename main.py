"""
Compatibility entrypoint.

Some environments/commands may attempt to run the ASGI app as:
  uvicorn main:app

The actual FastAPI application lives in:
  backend.app.main:app

This file re-exports `app` so the import path always works.
"""

from backend.app.main import app  # noqa: F401
