import { IngestQuestions } from "./IngestQuestions";
import type { IngestQuestion, WorkbookFile } from "../../shared/api/types";

export type IngestWorkflowStatus = "idle" | "uploading" | "starting" | "completed" | "failed";

type IngestScreenProps = {
  error?: string | null;
  fileName?: string;
  onBack?: () => void;
  questions?: IngestQuestion[];
  status?: IngestWorkflowStatus;
  workbook?: WorkbookFile | null;
};

export function IngestScreen({
  error = null,
  fileName,
  onBack,
  questions,
  status = "starting",
  workbook
}: IngestScreenProps) {
  const workbookName = workbook?.display_name ?? fileName ?? "New workbook";
  const sheetCount = Array.isArray(workbook?.structure?.sheets) ? workbook.structure.sheets.length : null;

  return (
    <main className="workflow-screen">
      <header className="workflow-header">
        <div>
          <h1>Ingest workbook</h1>
          <p>{workbookName}</p>
        </div>
        {onBack ? (
          <button className="secondary-button secondary-button--quiet" onClick={onBack} type="button">
            Back to chat
          </button>
        ) : null}
      </header>
      <section className="workflow-panel">
        <h2>Preparation</h2>
        <div className={`progress-chip ${status === "uploading" ? "progress-chip--active" : ""}`}>
          Uploading workbook
        </div>
        <div className={`progress-chip ${status === "starting" ? "progress-chip--active" : ""}`}>
          Asking Codex for structure questions
        </div>
        <div className={`progress-chip ${status === "completed" ? "progress-chip--active" : ""}`}>
          Ready for analyst review
        </div>
        <dl className="workflow-facts">
          <div>
            <dt>File</dt>
            <dd>{workbookName}</dd>
          </div>
          <div>
            <dt>Detected sheets</dt>
            <dd>{sheetCount ?? "Pending"}</dd>
          </div>
        </dl>
        {error ? (
          <div className="error-banner" role="alert">
            {error}
          </div>
        ) : null}
      </section>
      <IngestQuestions questions={questions} />
    </main>
  );
}
