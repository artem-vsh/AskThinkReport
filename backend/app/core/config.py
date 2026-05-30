from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "AskThinkReport"
    database_url: str = "sqlite:///./askthinkreport.dev.sqlite"
    artifact_root: str = ".artifacts"
    openai_model: str = "gpt-4.1-mini"

    model_config = SettingsConfigDict(env_prefix="ASKTHINKREPORT_")


@lru_cache
def get_settings() -> Settings:
    return Settings()
