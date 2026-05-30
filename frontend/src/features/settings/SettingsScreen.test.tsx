import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SettingsScreen } from "./SettingsScreen";
import { saveSettings, testModelConnection } from "./api";

vi.mock("./api", () => ({
  saveSettings: vi.fn().mockResolvedValue({ saved: true }),
  testModelConnection: vi.fn().mockResolvedValue({ ok: true, message: "Connected" })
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

    expect(testModelConnection).toHaveBeenCalledWith("local-key");
    expect(saveSettings).toHaveBeenCalledWith({
      modelKey: "local-key",
      testModel: "gpt-4.1-mini",
      keepLocal: true
    });
  });
});
