import { useState } from "react";
import { saveSettings, testModelConnection } from "./api";

type SaveStatus = "idle" | "saving" | "saved" | "testing" | "error";

export function SettingsScreen() {
  const [modelKey, setModelKey] = useState("");
  const [testModel, setTestModel] = useState("gpt-4.1-mini");
  const [keepLocal, setKeepLocal] = useState(true);
  const [status, setStatus] = useState<SaveStatus>("idle");

  async function handleSave() {
    setStatus("saving");
    try {
      await saveSettings({ modelKey, testModel, keepLocal });
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  async function handleTestModel() {
    setStatus("testing");
    try {
      await testModelConnection(modelKey);
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  return (
    <main className="workflow-screen">
      <header className="workflow-header">
        <h1>Settings</h1>
        <p>Configure local-first report generation.</p>
      </header>
      <section className="workflow-panel settings-form">
        <h2>Local workspace</h2>
        <label>
          <span>Model key</span>
          <input
            aria-label="Model key"
            onChange={(event) => setModelKey(event.target.value)}
            type="password"
            value={modelKey}
          />
        </label>
        <label>
          <span>Test model</span>
          <input
            aria-label="Test model"
            onChange={(event) => setTestModel(event.target.value)}
            value={testModel}
          />
        </label>
        <label className="checkbox-line">
          <input checked={keepLocal} onChange={(event) => setKeepLocal(event.target.checked)} type="checkbox" />
          <span>Keep source workbooks on device</span>
        </label>
        <div className="settings-actions">
          <button onClick={handleTestModel} type="button">Test model connection</button>
          <button onClick={handleSave} type="button">Save settings</button>
        </div>
        <div aria-live="polite" className="settings-status">
          {status === "idle" ? "Ready" : status}
        </div>
      </section>
    </main>
  );
}
