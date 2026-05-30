import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { listReportVersions, getReportMarkdown } from "./api";
import { ReportMarkdown } from "./ReportMarkdown";
import { ReportVersionPicker } from "./ReportVersionPicker";
import type { ReportVersion } from "../../shared/api/types";

type ReportDrawerProps = {
  isOpen: boolean;
  onClose: () => void;
  analysisStatus?: "idle" | "analyzing" | "ready";
  reportId?: string;
};

export function ReportDrawer({
  isOpen,
  onClose,
  analysisStatus = "ready",
  reportId
}: ReportDrawerProps) {
  const [versions, setVersions] = useState<ReportVersion[]>([]);
  const [versionId, setVersionId] = useState("");
  const [markdown, setMarkdown] = useState("");
  const dialogRef = useRef<HTMLElement | null>(null);
  const previouslyFocusedElement = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    previouslyFocusedElement.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();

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
      setVersions([]);
      setVersionId("");
      setMarkdown("");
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
  }, [isOpen, reportId]);

  useEffect(() => {
    if (!isOpen || !reportId || versionId.length === 0) {
      return;
    }

    let isMounted = true;
    async function loadMarkdown() {
      const response = await getReportMarkdown(versionId);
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
      <aside
        aria-label="Report preview"
        aria-modal="true"
        className="report-drawer"
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <header className="drawer-header">
          <div>
            <h2>Report preview</h2>
            <p>{analysisStatus === "analyzing" ? "Analysis is still running" : "Markdown report draft"}</p>
          </div>
          <button aria-label="Close report" className="icon-button" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </header>
        {reportId ? (
          <>
            <div className="drawer-tools">
              <ReportVersionPicker onChange={setVersionId} value={versionId} versions={versions} />
              {analysisStatus === "analyzing" ? <span className="analysis-spinner">Analyzing</span> : null}
            </div>
            <div className="markdown-body">
              <ReportMarkdown markdown={markdown} />
            </div>
          </>
        ) : (
          <div className="drawer-empty">
            <h3>No report selected</h3>
            <p>Run analysis from a chat to preview a generated report here.</p>
            {analysisStatus === "analyzing" ? <span className="analysis-spinner">Analyzing</span> : null}
          </div>
        )}
      </aside>
    </div>
  );
}
