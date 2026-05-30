import { apiGet } from "../../shared/api/client";
import type { ReportVersion } from "../../shared/api/types";

export function listReportVersions(runId: string) {
  return apiGet<ReportVersion[]>(`/api/reports/runs/${runId}/versions`);
}

export function getReportMarkdown(versionId: string) {
  return apiGet<{ markdown: string }>(`/api/reports/versions/${versionId}/markdown`);
}
