from collections.abc import Callable

from fastapi import HTTPException

from app.ai.gateway import ModelGateway
from app.ai.schemas import ModelRequest, ModelResult
from app.core.config import Settings
from app.features.settings.schemas import SettingsSummary
from app.features.settings.secrets import SecretStore


GatewayFactory = Callable[[str | None], ModelGateway]


class SettingsService:
    def __init__(
        self,
        *,
        secret_store: SecretStore,
        settings: Settings,
        gateway_factory: GatewayFactory | None = None,
    ) -> None:
        self.secret_store = secret_store
        self.settings = settings
        self.gateway_factory = gateway_factory or (lambda api_key: ModelGateway(api_key=api_key))

    def summary(self) -> SettingsSummary:
        try:
            api_key = self.secret_store.get_openai_api_key()
        except Exception:
            api_key = None
        return SettingsSummary(
            openai_api_key_configured=bool(api_key),
            openai_model=self.settings.openai_model,
        )

    def update(self, *, api_key: str | None = None, openai_model: str | None = None) -> SettingsSummary:
        if api_key is not None:
            try:
                self.secret_store.set_openai_api_key(api_key)
            except Exception:
                raise HTTPException(status_code=503, detail="Unable to store OpenAI API key.")
        if openai_model is not None:
            self.settings.openai_model = openai_model
        return self.summary()

    def update_api_key(self, api_key: str) -> SettingsSummary:
        return self.update(api_key=api_key)

    def test_model(self, *, api_key: str | None = None, openai_model: str | None = None) -> ModelResult:
        if api_key is None:
            try:
                api_key = self.secret_store.get_openai_api_key()
            except Exception:
                api_key = None
        gateway = self.gateway_factory(api_key)
        return gateway.generate(
            ModelRequest(
                model=openai_model or self.settings.openai_model,
                instructions="Return JSON confirming settings test connectivity.",
                input='{"task":"settings_test"}',
                model_settings={"response_format": "json"},
            )
        )
