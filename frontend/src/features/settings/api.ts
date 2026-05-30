import { apiPost, apiPut } from "../../shared/api/client";

export type SaveSettingsRequest = {
  apiKey: string;
};

export function saveSettings({ apiKey }: SaveSettingsRequest) {
  return apiPut<{ saved: true }, { api_key: string }>("/api/settings/api-key", { api_key: apiKey });
}

export function testModelConnection() {
  return apiPost<{ ok: boolean; message: string }>("/api/settings/test-model");
}
