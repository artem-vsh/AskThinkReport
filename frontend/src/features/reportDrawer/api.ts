import { apiGet } from "../../shared/api/client";
import type { ReportVersion } from "../../shared/api/types";

export function listReportVersions(reportId: string) {
  return apiGet<ReportVersion[]>(`/api/reports/${reportId}/versions`);
}

export function getReportMarkdown(reportId: string, versionId: string) {
  return apiGet<{ markdown: string }>(`/api/reports/${reportId}/versions/${versionId}`);
}
