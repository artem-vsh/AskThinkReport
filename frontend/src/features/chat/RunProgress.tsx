import { getRunStatus } from "./api";

const steps = ["Workbook ingestion", "Question synthesis", "Report draft"];

export function RunProgress() {
  void getRunStatus;

  return (
    <div className="run-progress" aria-label="Run progress">
      {steps.map((step, index) => (
        <span className={`progress-chip ${index === 0 ? "progress-chip--active" : ""}`} key={step}>
          {step}
        </span>
      ))}
    </div>
  );
}
