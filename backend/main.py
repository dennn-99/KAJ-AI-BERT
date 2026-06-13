"""
Compatibility entrypoint.

Some environments/commands may attempt to run the ASGI app as:
  uvicorn main:app

The actual FastAPI application lives in:
  app.main:app

This file re-exports `app` so both import paths work.
"""

from app.main import app  # noqa: F401
