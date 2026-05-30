const steps = ["Scope", "Preview", "Analysis", "Finalization", "Reflection"];

export function RunProgress() {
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
