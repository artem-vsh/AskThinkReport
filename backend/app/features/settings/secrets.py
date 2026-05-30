from typing import Protocol

import keyring


SERVICE_NAME = "AskThinkReport"
OPENAI_API_KEY_ACCOUNT = "openai_api_key"


class SecretStoreError(RuntimeError):
    pass


class SecretStore(Protocol):
    def get_openai_api_key(self) -> str | None:
        ...

    def set_openai_api_key(self, api_key: str) -> None:
        ...


class KeyringSecretStore:
    def get_openai_api_key(self) -> str | None:
        try:
            return keyring.get_password(SERVICE_NAME, OPENAI_API_KEY_ACCOUNT)
        except Exception:
            return None

    def set_openai_api_key(self, api_key: str) -> None:
        try:
            keyring.set_password(SERVICE_NAME, OPENAI_API_KEY_ACCOUNT, api_key)
        except Exception as exc:
            raise SecretStoreError("Unable to store OpenAI API key.") from exc


class InMemorySecretStore:
    def __init__(self) -> None:
        self.openai_api_key: str | None = None

    def get_openai_api_key(self) -> str | None:
        return self.openai_api_key

    def set_openai_api_key(self, api_key: str) -> None:
        self.openai_api_key = api_key
