from typing import Any, Protocol

from openai import OpenAI

from app.ai.schemas import ModelRequest, ModelResult


class ResponseClient(Protocol):
    def responses_create(self, **kwargs: Any) -> Any:
        ...


class OpenAIResponseClient:
    def __init__(self, api_key: str | None = None) -> None:
        self.client = OpenAI(api_key=api_key)

    def responses_create(self, **kwargs: Any) -> Any:
        return self.client.responses.create(**kwargs)


class ModelGateway:
    def __init__(self, client: ResponseClient | None = None, api_key: str | None = None) -> None:
        self.client = client or OpenAIResponseClient(api_key=api_key)

    def generate(self, request: ModelRequest) -> ModelResult:
        model_settings = self._normalize_model_settings(request.model_settings)
        kwargs: dict[str, Any] = {
            "model": request.model,
            "instructions": request.instructions,
            "input": self._input_with_json_mode_guard(request.input, model_settings),
        }
        kwargs.update(model_settings)
        response = self.client.responses_create(**kwargs)
        return ModelResult(output_text=self._extract_output_text(response), raw=self._to_raw(response))

    def _normalize_model_settings(self, settings: dict[str, Any]) -> dict[str, Any]:
        normalized = dict(settings)
        response_format = normalized.pop("response_format", None)
        if response_format == "json":
            normalized["text"] = {"format": {"type": "json_object"}}
        return normalized

    def _input_with_json_mode_guard(self, input_text: str, settings: dict[str, Any]) -> str:
        text_format = settings.get("text", {}).get("format", {}) if isinstance(settings.get("text"), dict) else {}
        if text_format.get("type") != "json_object":
            return input_text
        if "json" in input_text.lower():
            return input_text
        return f"The following request payload is JSON. Return only valid JSON.\n\n{input_text}"

    def _extract_output_text(self, response: Any) -> str:
        if isinstance(response, dict):
            return str(response.get("output_text", ""))
        return str(getattr(response, "output_text", ""))

    def _to_raw(self, response: Any) -> dict[str, Any]:
        if isinstance(response, dict):
            return response
        if hasattr(response, "model_dump"):
            return response.model_dump()
        return {"output_text": self._extract_output_text(response)}
