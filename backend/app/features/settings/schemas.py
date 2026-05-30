from pydantic import BaseModel, Field, field_validator


class SettingsSummary(BaseModel):
    openai_api_key_configured: bool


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
