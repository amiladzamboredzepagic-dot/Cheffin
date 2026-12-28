from pathlib import Path
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]
ENV_PATH = BASE_DIR / ".env"

class Settings(BaseSettings):
    mongo_uri: str = Field(default="mongodb://localhost:27017")
    database_name: str = Field(default="cheffin")
    jwt_secret: str | None = None
    google_client_id: str | None = None
    openai_api_key: str | None = None
    usda_fdc_api_key: str | None = None
    recipe_llm_model: str = "gpt-4o-mini"
    transcription_model: str = "gpt-4o-mini-transcribe"
    youtube_max_duration_seconds: int = 1800
    youtube_max_audio_bytes: int = 24 * 1024 * 1024
    youtube_audio_fallback_timeout_seconds: int = 600

    model_config = SettingsConfigDict(
        env_file=ENV_PATH,
        env_file_encoding="utf-8",
        extra="ignore"
    )

    @property
    def mongo_uri_str(self) -> str:
        return str(self.mongo_uri)

    @property
    def database_name_str(self) -> str:
        return str(self.database_name)

settings = Settings()
