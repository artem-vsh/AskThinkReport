from fastapi import APIRouter, Request

from app.features.settings.schemas import (
    ApiKeyUpdate,
    SettingsSummary,
    SettingsTestModelRequest,
    SettingsTestModelResult,
    SettingsUpdate,
)
from app.features.settings.service import SettingsService


router = APIRouter(prefix="/api/settings", tags=["settings"])


def get_settings_service(request: Request) -> SettingsService:
    return request.app.state.settings_service


@router.get("", response_model=SettingsSummary)
def read_settings(request: Request) -> SettingsSummary:
    return get_settings_service(request).summary()


@router.put("/api-key", response_model=SettingsSummary)
def update_api_key(payload: ApiKeyUpdate, request: Request) -> SettingsSummary:
    return get_settings_service(request).update_api_key(payload.api_key)


@router.put("", response_model=SettingsSummary)
def update_settings(payload: SettingsUpdate, request: Request) -> SettingsSummary:
    return get_settings_service(request).update(api_key=payload.api_key, openai_model=payload.openai_model)


@router.post("/test-model", response_model=SettingsTestModelResult)
def test_model(request: Request, payload: SettingsTestModelRequest = SettingsTestModelRequest()) -> SettingsTestModelResult:
    result = get_settings_service(request).test_model(api_key=payload.api_key, openai_model=payload.openai_model)
    return SettingsTestModelResult(ok=True, output_text=result.output_text)
