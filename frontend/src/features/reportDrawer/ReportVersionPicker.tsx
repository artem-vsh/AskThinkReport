import type { ReportVersion } from "../../shared/api/types";

type ReportVersionPickerProps = {
  versions: ReportVersion[];
  value: string;
  onChange: (versionId: string) => void;
};

export function ReportVersionPicker({ versions, value, onChange }: ReportVersionPickerProps) {
  return (
    <label className="version-picker">
      <span>Version</span>
      <select aria-label="Report version" onChange={(event) => onChange(event.target.value)} value={value}>
        {versions.map((version) => (
          <option key={version.id} value={version.id}>
            {formatReportVersionLabel(version)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function formatReportVersionLabel(version: ReportVersion) {
  const kind = version.kind.trim() || "report";
  const status = version.status.trim() || "unknown";
  return `${kind} v${version.version} (${status})`;
}
