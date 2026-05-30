import { X } from "lucide-react";
import { useState } from "react";
import { listReportVersions, getReportMarkdown } from "./api";
import { ReportMarkdown } from "./ReportMarkdown";
import { ReportVersionPicker } from "./ReportVersionPicker";

const sampleVersions = [
  { id: "v2", label: "Draft v2", createdAt: "2026-05-30" },
  { id: "v1", label: "Draft v1", createdAt: "2026-05-29" }
];

const sampleMarkdown = `# Margin bridge report

Revenue is directionally consistent after normalizing period labels.

![Workbook chart preview](https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80)
`;

type ReportDrawerProps = {
  isOpen: boolean;
  onClose: () => void;
  analysisStatus?: "idle" | "analyzing" | "ready";
};

export function ReportDrawer({ isOpen, onClose, analysisStatus = "ready" }: ReportDrawerProps) {
  void listReportVersions;
  void getReportMarkdown;
  const [versionId, setVersionId] = useState(sampleVersions[0].id);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="drawer-backdrop">
      <aside aria-label="Report preview" className="report-drawer" role="dialog">
        <header className="drawer-header">
          <div>
            <h2>Report preview</h2>
            <p>{analysisStatus === "analyzing" ? "Analysis is still running" : "Markdown report draft"}</p>
          </div>
          <button aria-label="Close report" className="icon-button" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </header>
        <div className="drawer-tools">
          <ReportVersionPicker onChange={setVersionId} value={versionId} versions={sampleVersions} />
          {analysisStatus === "analyzing" ? <span className="analysis-spinner">Analyzing</span> : null}
        </div>
        <div className="markdown-body">
          <ReportMarkdown markdown={sampleMarkdown} />
        </div>
      </aside>
    </div>
  );
}
