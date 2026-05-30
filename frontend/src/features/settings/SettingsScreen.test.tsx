import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SettingsScreen } from "./SettingsScreen";
import { saveSettings, testModelConnection } from "./api";

vi.mock("./api", () => ({
  saveSettings: vi.fn().mockResolvedValue({ openai_api_key_configured: true, default_model: "gpt-4.1-mini" }),
  testModelConnection: vi.fn().mockResolvedValue({ ok: true, output_text: "Connected" })
}));

describe("SettingsScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders local-first workspace settings", () => {
    render(<SettingsScreen />);

    expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument();
    expect(screen.getByText("Local workspace")).toBeInTheDocument();
    expect(screen.getByLabelText("Keep source workbooks on device")).toBeChecked();
  });

  it("saves settings and tests model connection through the feature API", async () => {
    const user = userEvent.setup();
    render(<SettingsScreen />);

    await user.type(screen.getByLabelText("Model key"), "local-key");
    await user.click(screen.getByRole("button", { name: "Test model connection" }));
    await user.click(screen.getByRole("button", { name: "Save settings" }));

    expect(testModelConnection).toHaveBeenCalledWith();
    expect(saveSettings).toHaveBeenCalledWith({
      apiKey: "local-key"
    });
  });
});
