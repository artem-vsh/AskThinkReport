from typing import Any

from pydantic import BaseModel, Field


class ModelRequest(BaseModel):
    model: str
    instructions: str
    input: str
    model_settings: dict[str, Any] = Field(default_factory=dict)


class ModelResult(BaseModel):
    output_text: str
    raw: dict[str, Any] = Field(default_factory=dict)
