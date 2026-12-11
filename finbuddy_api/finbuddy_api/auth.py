from hmac import compare_digest
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

bearer = HTTPBearer(auto_error=False)
database_health_bearer = HTTPBearer(auto_error=False, scheme_name="DatabaseHealthBearer")


def require_database_health_token(
    request: Request,
    credentials: Annotated[
        HTTPAuthorizationCredentials | None, Depends(database_health_bearer)
    ],
) -> None:
    token = request.app.state.settings.health_db_token
    if token is None or not token.get_secret_value().strip():
        raise HTTPException(status_code=404, detail="Not Found")
    if credentials is None or not compare_digest(
        credentials.credentials.encode(), token.get_secret_value().encode()
    ):
        raise HTTPException(
            status_code=401,
            detail="A valid database health token is required",
            headers={"WWW-Authenticate": "Bearer"},
        )


def require_subject(
    request: Request,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> str:
    unauthorized = HTTPException(
        status_code=401,
        detail="A valid Auth0 access token is required",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if credentials is None:
        raise unauthorized

    token = credentials.credentials
    settings = request.app.state.settings
    issuers = [str(settings.auth0_issuer)]
    if settings.auth0_custom_issuer is not None:
        issuers.append(str(settings.auth0_custom_issuer))
    try:
        header = jwt.get_unverified_header(token)
        key_id = header.get("kid")
        if header.get("alg") != "RS256" or not isinstance(key_id, str) or not key_id:
            raise unauthorized

        # Both domains must use the configured tenant's signing keys.
        signing_key = request.app.state.jwks.get_signing_key_from_jwt(token)
        claims = jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            issuer=issuers,
            audience=settings.auth0_audience,
            options={"require": ["exp", "iss", "aud", "sub"]},
        )
    except jwt.PyJWKClientConnectionError as error:
        raise HTTPException(status_code=503, detail="Auth0 signing keys are unavailable") from error
    except jwt.PyJWTError as error:
        raise unauthorized from error

    subject = claims["sub"]
    if not subject.strip() or claims.get("gty") == "client-credentials" or subject.endswith("@clients"):
        raise unauthorized
    authentication_time = claims.get("https://finbuddy.soumyadipnayak.in/authenticated_at")
    if type(authentication_time) is int and authentication_time > 0:
        request.state.authentication_time = authentication_time
    return subject
