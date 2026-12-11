from pydantic import AnyHttpUrl, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    auth0_issuer: AnyHttpUrl
    auth0_audience: str
    database_url: SecretStr
    auth0_custom_issuer: AnyHttpUrl | None = None
    health_db_token: SecretStr | None = None
    auth0_management_issuer: AnyHttpUrl | None = None
    auth0_management_client_id: str | None = None
    auth0_management_client_secret: SecretStr | None = None

    @field_validator("auth0_issuer", "auth0_custom_issuer", "auth0_management_issuer")
    @classmethod
    def validate_issuer(cls, issuer: AnyHttpUrl | None) -> AnyHttpUrl | None:
        if issuer is None:
            return None
        if (
            issuer.scheme != "https"
            or issuer.path != "/"
            or issuer.username is not None
            or issuer.password is not None
            or issuer.query is not None
            or issuer.fragment is not None
        ):
            raise ValueError("Auth0 issuer must be an HTTPS tenant or custom domain")
        return issuer

    @field_validator("auth0_audience")
    @classmethod
    def validate_audience(cls, audience: str) -> str:
        if not audience.strip():
            raise ValueError("AUTH0_AUDIENCE must be the Auth0 API identifier")
        return audience
