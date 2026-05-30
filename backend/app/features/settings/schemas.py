from pydantic import BaseModel, Field


class SettingsSummary(BaseModel):
    openai_api_key_configured: bool


class ApiKeyUpdate(BaseModel):
    api_key: str = Field(min_length=1)


class SettingsTestModelResult(BaseModel):
    ok: bool
    output_text: str
