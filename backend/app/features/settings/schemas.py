from pydantic import BaseModel, Field, field_validator


class SettingsSummary(BaseModel):
    openai_api_key_configured: bool
    openai_model: str


class SettingsUpdate(BaseModel):
    api_key: str | None = Field(default=None)
    openai_model: str | None = Field(default=None)

    @field_validator("api_key", "openai_model")
    @classmethod
    def trim_optional_values(cls, value: str | None) -> str | None:
        if value is None:
            return None
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Value cannot be blank.")
        return trimmed


class ApiKeyUpdate(BaseModel):
    api_key: str = Field(min_length=1)

    @field_validator("api_key")
    @classmethod
    def trim_and_validate_api_key(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("API key cannot be blank.")
        return trimmed


class SettingsTestModelResult(BaseModel):
    ok: bool
    output_text: str


class SettingsTestModelRequest(BaseModel):
    api_key: str | None = Field(default=None)
    openai_model: str | None = Field(default=None)

    @field_validator("api_key", "openai_model")
    @classmethod
    def trim_optional_values(cls, value: str | None) -> str | None:
        if value is None:
            return None
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Value cannot be blank.")
        return trimmed
