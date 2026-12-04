import logging
from contextlib import asynccontextmanager
from os import environ
from typing import Annotated

import jwt
import psycopg
from fastapi import Depends, FastAPI, HTTPException, Request

from .auth import require_database_health_token, require_subject
from .config import ApiDocsSettings, Settings
from .finance import router as finance_router

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = Settings()
    app.state.settings = settings
    app.state.jwks = jwt.PyJWKClient(
        f"{settings.auth0_issuer}.well-known/jwks.json", timeout=5
    )
    yield


local_docs = "RENDER" not in environ and ApiDocsSettings().finbuddy_local_docs
app = FastAPI(
    title="FinBuddy API",
    lifespan=lifespan,
    openapi_url="/openapi.json" if local_docs else None,
    docs_url="/docs" if local_docs else None,
    redoc_url="/redoc" if local_docs else None,
)
app.include_router(finance_router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/health/db", dependencies=[Depends(require_database_health_token)])
def database_health(request: Request) -> dict[str, str]:
    settings = request.app.state.settings
    try:
        with psycopg.connect(
            settings.database_url.get_secret_value(),
            connect_timeout=10,
            autocommit=True,
        ) as connection:
            result = connection.execute("SELECT current_database(), current_user").fetchone()
    except psycopg.Error as error:
        logger.warning("Database health check failed (%s)", type(error).__name__)
        raise HTTPException(status_code=503, detail="Database is unavailable") from error

    if result != ("finbuddy", "finbuddy_api"):
        logger.warning("Database health check found an unexpected database or role")
        raise HTTPException(status_code=503, detail="Database is unavailable")
    return {"status": "ok"}


@app.get("/auth/me")
def auth_me(subject: Annotated[str, Depends(require_subject)]) -> dict[str, str]:
    return {"sub": subject}
