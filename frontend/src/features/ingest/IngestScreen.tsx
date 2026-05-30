import { getIngestStatus } from "./api";
import { IngestQuestions } from "./IngestQuestions";

export function IngestScreen() {
  void getIngestStatus;

  return (
    <main className="workflow-screen">
      <header className="workflow-header">
        <h1>Ingest workbook</h1>
        <p>Prepare messy Excel sources before report generation.</p>
      </header>
      <section className="workflow-panel">
        <h2>Preparation</h2>
        <div className="progress-chip progress-chip--active">Parsing workbook structure</div>
        <div className="progress-chip">Detecting reportable tables</div>
      </section>
      <IngestQuestions />
    </main>
  );
}
