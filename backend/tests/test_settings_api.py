from fastapi.testclient import TestClient

from app.ai.schemas import ModelResult
from app.features.settings.secrets import InMemorySecretStore
from app.main import create_app


class DeterministicGateway:
    def __init__(self) -> None:
        self.requests = []

    def generate(self, request):
        self.requests.append(request)
        return ModelResult(output_text='{"settings_test": true}', raw={"id": "fake"})


def test_settings_api_round_trips_api_key() -> None:
    secret_store = InMemorySecretStore()
    client = TestClient(create_app(secret_store=secret_store))

    initial = client.get("/api/settings")
    assert initial.status_code == 200
    assert initial.json() == {"openai_api_key_configured": False}

    updated = client.put("/api/settings/api-key", json={"api_key": "sk-test"})
    assert updated.status_code == 200
    assert updated.json() == {"openai_api_key_configured": True}

    summary = client.get("/api/settings")
    assert summary.json() == {"openai_api_key_configured": True}


def test_settings_api_test_model_uses_injected_gateway() -> None:
    gateway = DeterministicGateway()
    seen_api_keys = []
    secret_store = InMemorySecretStore()
    secret_store.set_openai_api_key("sk-test")
    client = TestClient(
        create_app(
            secret_store=secret_store,
            gateway_factory=lambda api_key: seen_api_keys.append(api_key) or gateway,
        )
    )

    response = client.post("/api/settings/test-model")

    assert response.status_code == 200
    assert response.json() == {"ok": True, "output_text": '{"settings_test": true}'}
    assert seen_api_keys == ["sk-test"]
    assert gateway.requests[0].input == '{"task":"settings_test"}'
    assert gateway.requests[0].model_settings == {"response_format": "json"}
