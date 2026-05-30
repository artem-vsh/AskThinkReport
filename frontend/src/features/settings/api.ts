import { apiPost } from "../../shared/api/client";
import type { SettingsPayload } from "../../shared/api/types";

export function saveSettings(settings: SettingsPayload) {
  return apiPost<{ saved: true }, SettingsPayload>("/api/settings", settings);
}

export function testModelConnection(modelKey: string) {
  return apiPost<{ ok: boolean; message: string }, { modelKey: string }>("/api/settings/test-model", { modelKey });
}
