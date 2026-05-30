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


class FailingSecretStore:
    def get_openai_api_key(self):
        raise RuntimeError("keyring read failed")

    def set_openai_api_key(self, api_key):
        raise RuntimeError("keyring write failed")


def test_settings_api_round_trips_api_key() -> None:
    secret_store = InMemorySecretStore()
    client = TestClient(create_app(secret_store=secret_store))

    initial = client.get("/api/settings")
    assert initial.status_code == 200
    assert initial.json() == {"openai_api_key_configured": False}

    updated = client.put("/api/settings/api-key", json={"api_key": "sk-test"})
    assert updated.status_code == 200
    assert updated.json() == {"openai_api_key_configured": True}
    assert secret_store.get_openai_api_key() == "sk-test"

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


def test_settings_api_trims_and_rejects_blank_api_keys() -> None:
    secret_store = InMemorySecretStore()
    client = TestClient(create_app(secret_store=secret_store))

    response = client.put("/api/settings/api-key", json={"api_key": "  sk-trimmed  "})
    assert response.status_code == 200
    assert secret_store.get_openai_api_key() == "sk-trimmed"

    blank = client.put("/api/settings/api-key", json={"api_key": "   "})
    assert blank.status_code == 422


def test_settings_api_handles_secret_store_failures() -> None:
    client = TestClient(create_app(secret_store=FailingSecretStore()), raise_server_exceptions=False)

    summary = client.get("/api/settings")
    assert summary.status_code == 200
    assert summary.json() == {"openai_api_key_configured": False}

    update = client.put("/api/settings/api-key", json={"api_key": "sk-test"})
    assert update.status_code == 503
    assert update.json()["detail"] == "Unable to store OpenAI API key."
