import { useEffect, useState } from "react";
import { getSettings, saveSettings, testModelConnection } from "./api";

type SaveStatus = "idle" | "saving" | "saved" | "testing" | "error";

const DEFAULT_OPENAI_MODEL = "gpt-5.5";
const MODEL_OPTIONS = [DEFAULT_OPENAI_MODEL, "gpt-4.1-mini", "gpt-4.1", "gpt-4o", "o4-mini"];
const SAVED_API_KEY_MASK = "••••••••••••";

type SettingsScreenProps = {
  onBack?: () => void;
};

export function SettingsScreen({ onBack }: SettingsScreenProps) {
  const [modelKey, setModelKey] = useState("");
  const [isUsingSavedKeyMask, setIsUsingSavedKeyMask] = useState(false);
  const [targetModel, setTargetModel] = useState(DEFAULT_OPENAI_MODEL);
  const [status, setStatus] = useState<SaveStatus>("idle");

  useEffect(() => {
    let isActive = true;

    getSettings()
      .then((settings) => {
        if (isActive) {
          setTargetModel(settings.openai_model);
          if (settings.openai_api_key_configured) {
            setModelKey(SAVED_API_KEY_MASK);
            setIsUsingSavedKeyMask(true);
          } else {
            setModelKey("");
            setIsUsingSavedKeyMask(false);
          }
        }
      })
      .catch(() => undefined);

    return () => {
      isActive = false;
    };
  }, []);

  function apiKeyForRequest() {
    if (isUsingSavedKeyMask) {
      return undefined;
    }
    return modelKey.trim() || undefined;
  }

  function handleModelKeyChange(value: string) {
    setModelKey(value);
    setIsUsingSavedKeyMask(false);
  }

  function handleModelKeyFocus() {
    if (isUsingSavedKeyMask) {
      setModelKey("");
      setIsUsingSavedKeyMask(false);
    }
  }

  async function handleSave() {
    const openaiModel = targetModel.trim();
    if (!openaiModel) {
      setStatus("error");
      return;
    }
    setStatus("saving");
    try {
      const savedSettings = await saveSettings({ apiKey: apiKeyForRequest(), openaiModel });
      setTargetModel(savedSettings.openai_model);
      if (savedSettings.openai_api_key_configured) {
        setModelKey(SAVED_API_KEY_MASK);
        setIsUsingSavedKeyMask(true);
      } else {
        setModelKey("");
        setIsUsingSavedKeyMask(false);
      }
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  async function handleTestModel() {
    const openaiModel = targetModel.trim();
    if (!openaiModel) {
      setStatus("error");
      return;
    }
    setStatus("testing");
    try {
      await testModelConnection({ apiKey: apiKeyForRequest(), openaiModel });
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  return (
    <main className="workflow-screen">
      <header className="workflow-header">
        <div>
          <h1>Settings</h1>
          <p>Configure local-first report generation.</p>
        </div>
        {onBack ? (
          <button className="secondary-button secondary-button--quiet" onClick={onBack} type="button">
            Back to chat
          </button>
        ) : null}
      </header>
      <section className="workflow-panel settings-form">
        <h2>Local workspace</h2>
        <label>
          <span>Model key</span>
          <input
            aria-label="Model key"
            autoComplete="off"
            onChange={(event) => handleModelKeyChange(event.target.value)}
            onFocus={handleModelKeyFocus}
            type="password"
            value={modelKey}
          />
        </label>
        <label>
          <span>Target OpenAI model</span>
          <input
            aria-label="Target OpenAI model"
            list="openai-model-options"
            onChange={(event) => setTargetModel(event.target.value)}
            value={targetModel}
          />
          <datalist id="openai-model-options">
            {MODEL_OPTIONS.map((model) => (
              <option key={model} value={model} />
            ))}
          </datalist>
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
