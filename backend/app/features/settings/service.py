from collections.abc import Callable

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
        return SettingsSummary(
            openai_api_key_configured=bool(self.secret_store.get_openai_api_key())
        )

    def update_api_key(self, api_key: str) -> SettingsSummary:
        self.secret_store.set_openai_api_key(api_key)
        return self.summary()

    def test_model(self) -> ModelResult:
        gateway = self.gateway_factory(self.secret_store.get_openai_api_key())
        return gateway.generate(
            ModelRequest(
                model=self.settings.openai_model,
                instructions="Return JSON confirming settings test connectivity.",
                input='{"task":"settings_test"}',
                model_settings={"response_format": "json"},
            )
        )
