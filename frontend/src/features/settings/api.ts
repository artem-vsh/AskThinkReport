import { apiGet, apiPost, apiPut } from "../../shared/api/client";

export type SettingsSummary = {
  openai_api_key_configured: boolean;
  openai_model: string;
};

export type TestModelResponse = {
  ok: boolean;
  output_text: string;
};

export type SaveSettingsRequest = {
  apiKey?: string;
  openaiModel: string;
};

export function getSettings() {
  return apiGet<SettingsSummary>("/api/settings");
}

export function saveSettings({ apiKey, openaiModel }: SaveSettingsRequest) {
  return apiPut<SettingsSummary, { api_key?: string; openai_model: string }>("/api/settings", {
    api_key: apiKey,
    openai_model: openaiModel
  });
}

export function testModelConnection({ apiKey, openaiModel }: SaveSettingsRequest) {
  return apiPost<TestModelResponse, { api_key?: string; openai_model: string }>("/api/settings/test-model", {
    api_key: apiKey,
    openai_model: openaiModel
  });
}
