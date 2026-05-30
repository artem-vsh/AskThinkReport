import { apiPost, apiPut } from "../../shared/api/client";

export type SettingsSummary = {
  openai_api_key_configured: boolean;
  default_model?: string | null;
};

export type TestModelResponse = {
  ok: boolean;
  output_text: string;
};

export type SaveSettingsRequest = {
  apiKey: string;
};

export function saveSettings({ apiKey }: SaveSettingsRequest) {
  return apiPut<SettingsSummary, { api_key: string }>("/api/settings/api-key", { api_key: apiKey });
}

export function testModelConnection() {
  return apiPost<TestModelResponse>("/api/settings/test-model");
}
