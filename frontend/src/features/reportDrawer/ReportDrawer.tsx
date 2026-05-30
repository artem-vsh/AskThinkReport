import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { listReportVersions, getReportMarkdown } from "./api";
import { ReportMarkdown } from "./ReportMarkdown";
import { ReportVersionPicker } from "./ReportVersionPicker";
import type { ReportVersion } from "../../shared/api/types";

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
  reportId?: string;
  initialMarkdown?: string;
  initialVersions?: ReportVersion[];
};

export function ReportDrawer({
  isOpen,
  onClose,
  analysisStatus = "ready",
  reportId,
  initialMarkdown = sampleMarkdown,
  initialVersions = sampleVersions
}: ReportDrawerProps) {
  const [versions, setVersions] = useState<ReportVersion[]>(initialVersions);
  const [versionId, setVersionId] = useState(initialVersions[0]?.id ?? "");
  const [markdown, setMarkdown] = useState(initialMarkdown);
  const previouslyFocusedElement = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    previouslyFocusedElement.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocusedElement.current?.focus();
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !reportId) {
      setVersions(initialVersions);
      setVersionId(initialVersions[0]?.id ?? "");
      setMarkdown(initialMarkdown);
      return;
    }

    let isMounted = true;
    const activeReportId = reportId;

    async function loadVersions() {
      const nextVersions = await listReportVersions(activeReportId);
      if (!isMounted) {
        return;
      }
      setVersions(nextVersions);
      setVersionId(nextVersions[0]?.id ?? "");
    }

    void loadVersions();

    return () => {
      isMounted = false;
    };
  }, [initialMarkdown, initialVersions, isOpen, reportId]);

  useEffect(() => {
    if (!isOpen || !reportId || versionId.length === 0) {
      return;
    }

    let isMounted = true;
    const activeReportId = reportId;

    async function loadMarkdown() {
      const response = await getReportMarkdown(activeReportId, versionId);
      if (isMounted) {
        setMarkdown(response.markdown);
      }
    }

    void loadMarkdown();

    return () => {
      isMounted = false;
    };
  }, [isOpen, reportId, versionId]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="drawer-backdrop">
      <aside aria-label="Report preview" aria-modal="true" className="report-drawer" role="dialog">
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
          <ReportVersionPicker onChange={setVersionId} value={versionId} versions={versions} />
          {analysisStatus === "analyzing" ? <span className="analysis-spinner">Analyzing</span> : null}
        </div>
        <div className="markdown-body">
          <ReportMarkdown markdown={markdown} />
        </div>
      </aside>
    </div>
  );
}
