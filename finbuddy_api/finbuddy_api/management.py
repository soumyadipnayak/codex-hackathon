import json
import logging
from urllib.error import URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

from fastapi import HTTPException

from .config import Settings

logger = logging.getLogger(__name__)


def delete_auth0_user(settings: Settings, subject: str) -> None:
    issuer = str(settings.auth0_management_issuer or settings.auth0_issuer)
    try:
        token_request = Request(
            f"{issuer}oauth/token",
            data=json.dumps({
                "grant_type": "client_credentials",
                "client_id": settings.auth0_management_client_id,
                "client_secret": settings.auth0_management_client_secret.get_secret_value(),
                "audience": f"{issuer}api/v2/",
                "scope": "delete:users",
            }).encode(),
            headers={"Content-Type": "application/json"},
        )
        with urlopen(token_request, timeout=10) as response:
            token = json.load(response).get("access_token")
        if not isinstance(token, str) or not token:
            raise ValueError("Missing Management API token")
        delete_request = Request(
            f"{issuer}api/v2/users/{quote(subject, safe='')}",
            method="DELETE",
            headers={"Authorization": f"Bearer {token}"},
        )
        with urlopen(delete_request, timeout=10) as response:
            if response.status != 204:
                raise ValueError("Unexpected delete response")
    except (URLError, TimeoutError, ValueError, AttributeError) as error:
        logger.warning("Auth0 account deletion could not be confirmed (%s)", type(error).__name__)
        raise HTTPException(503, "Account deletion is pending. Try again.") from error
