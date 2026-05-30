from app.ai.gateway import ModelGateway, OpenAIResponseClient
from app.ai.schemas import ModelRequest


class DeterministicClient:
    def __init__(self) -> None:
        self.calls = []

    def responses_create(self, **kwargs):
        self.calls.append(kwargs)
        return {"id": "resp_1", "output_text": '{"ok": true}', "model": kwargs["model"]}


def test_model_gateway_uses_injected_response_client() -> None:
    client = DeterministicClient()
    gateway = ModelGateway(client=client)

    result = gateway.generate(
        ModelRequest(
            model="gpt-test",
            instructions="Return JSON.",
            input="Question",
            model_settings={"response_format": "json"},
        )
    )

    assert result.output_text == '{"ok": true}'
    assert result.raw["id"] == "resp_1"
    assert client.calls == [
        {
            "model": "gpt-test",
            "instructions": "Return JSON.",
            "input": "The following request payload is JSON. Return only valid JSON.\n\nQuestion",
            "text": {"format": {"type": "json_object"}},
        }
    ]
    assert "response_format" not in client.calls[0]


def test_openai_response_client_uses_configured_api_key(monkeypatch) -> None:
    captured = {}

    class FakeResponses:
        def create(self, **kwargs):
            captured["create_kwargs"] = kwargs
            return {"output_text": '{"ok": true}'}

    class FakeOpenAI:
        def __init__(self, api_key=None):
            captured["api_key"] = api_key
            self.responses = FakeResponses()

    monkeypatch.setattr("app.ai.gateway.OpenAI", FakeOpenAI)

    gateway = ModelGateway(api_key="sk-configured")
    result = gateway.generate(
        ModelRequest(
            model="gpt-test",
            instructions="Return JSON.",
            input="Question",
            model_settings={"response_format": "json"},
        )
    )

    assert result.output_text == '{"ok": true}'
    assert captured["api_key"] == "sk-configured"
    assert "valid JSON" in captured["create_kwargs"]["input"]
    assert captured["create_kwargs"]["text"]["format"]["type"] == "json_object"
    assert "response_format" not in captured["create_kwargs"]


def test_model_gateway_leaves_plain_text_input_unchanged_without_json_mode() -> None:
    client = DeterministicClient()
    gateway = ModelGateway(client=client)

    gateway.generate(
        ModelRequest(
            model="gpt-test",
            instructions="Answer normally.",
            input="Question",
            model_settings={},
        )
    )

    assert client.calls[0]["input"] == "Question"
    assert "text" not in client.calls[0]
