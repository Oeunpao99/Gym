from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


DEV_SECRET_KEY = "dev-secret-change-me"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg2://gym:gym@localhost:5433/gym"
    secret_key: str = DEV_SECRET_KEY
    access_token_expire_minutes: int = 480
    cors_origins: str = "http://localhost:5173"
    port: int = 8000
    # From @BotFather in Telegram. The bot stays off while this is empty.
    telegram_bot_token: str = ""
    telegram_api_url: str = "https://api.telegram.org"
    # Set by Vercel itself. There the backend runs in short-lived copies instead of one process.
    serverless: bool = Field(False, validation_alias="VERCEL")
    # Also set by Vercel: the address of the live site, without https://.
    public_host: str = Field("", validation_alias="VERCEL_PROJECT_PRODUCTION_URL")

    @field_validator("database_url")
    @classmethod
    def _use_psycopg2(cls, url: str) -> str:
        # Hosted databases hand out postgres://, which SQLAlchemy does not accept.
        return url.replace("postgres://", "postgresql://", 1)

    @model_validator(mode="after")
    def _require_secret_online(self):
        # The default key is public, so with it anyone could make their own login.
        if self.serverless and self.secret_key == DEV_SECRET_KEY:
            raise ValueError("Set SECRET_KEY to a long random text before deploying")
        return self

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
