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
            {version.label}
          </option>
        ))}
      </select>
    </label>
  );
}
