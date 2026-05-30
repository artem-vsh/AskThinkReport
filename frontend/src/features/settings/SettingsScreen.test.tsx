import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LeftRail } from "../leftRail/LeftRail";
import { SettingsScreen } from "./SettingsScreen";
import { getSettings, saveSettings, testModelConnection } from "./api";

vi.mock("./api", () => ({
  getSettings: vi.fn().mockResolvedValue({ openai_api_key_configured: false, openai_model: "gpt-5.5" }),
  saveSettings: vi.fn().mockResolvedValue({ openai_api_key_configured: true, openai_model: "gpt-4.1" }),
  testModelConnection: vi.fn().mockResolvedValue({ ok: true, output_text: "Connected" })
}));

describe("SettingsScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the left rail settings affordance as an accessible icon tool button", () => {
    render(<LeftRail onOpenSettings={vi.fn()} />);

    const settingsButton = screen.getByRole("button", { name: "Open settings" });

    expect(settingsButton).toHaveClass("icon-button");
    expect(settingsButton).toHaveAttribute("title", "Open settings");
    expect(settingsButton).toContainHTML("<svg");
    expect(settingsButton).toHaveTextContent("");
  });

  it("loads local-first workspace settings from the feature API", async () => {
    render(<SettingsScreen />);

    expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument();
    expect(screen.getByText("Local workspace")).toBeInTheDocument();
    expect(screen.queryByLabelText("Keep source workbooks on device")).not.toBeInTheDocument();
    expect(await screen.findByDisplayValue("gpt-5.5")).toBeInTheDocument();
    expect(getSettings).toHaveBeenCalledWith();
  });

  it("uses gpt-5.5 as the frontend default and exposes it in the model options", async () => {
    vi.mocked(getSettings).mockRejectedValueOnce(new Error("settings unavailable"));

    const { container } = render(<SettingsScreen />);

    expect(screen.getByLabelText("Target OpenAI model")).toHaveDisplayValue("gpt-5.5");
    expect(container.querySelector('datalist option[value="gpt-5.5"]')).toBeInTheDocument();
    expect(screen.queryByLabelText("Keep source workbooks on device")).not.toBeInTheDocument();
  });

  it("saves settings and tests the selected model connection through the feature API", async () => {
    const user = userEvent.setup();
    render(<SettingsScreen />);

    const modelInput = await screen.findByLabelText("Target OpenAI model");
    await user.clear(modelInput);
    await user.type(modelInput, "gpt-4.1");
    await user.type(screen.getByLabelText("Model key"), "local-key");
    await user.click(screen.getByRole("button", { name: "Test model connection" }));
    await user.click(screen.getByRole("button", { name: "Save settings" }));

    expect(testModelConnection).toHaveBeenCalledWith({
      apiKey: "local-key",
      openaiModel: "gpt-4.1"
    });
    expect(saveSettings).toHaveBeenCalledWith({
      apiKey: "local-key",
      openaiModel: "gpt-4.1"
    });
  });

  it("shows a masked model key value when a key is already configured", async () => {
    vi.mocked(getSettings).mockResolvedValueOnce({
      openai_api_key_configured: true,
      openai_model: "gpt-4.1"
    });

    render(<SettingsScreen />);

    const modelKeyInput = await screen.findByLabelText("Model key");

    expect(modelKeyInput).toHaveDisplayValue("••••••••••••");
  });

  it("does not send the masked saved-key placeholder when saving unchanged settings", async () => {
    const user = userEvent.setup();
    vi.mocked(getSettings).mockResolvedValueOnce({
      openai_api_key_configured: true,
      openai_model: "gpt-4.1"
    });

    render(<SettingsScreen />);

    await screen.findByDisplayValue("••••••••••••");
    await user.click(screen.getByRole("button", { name: "Save settings" }));

    expect(saveSettings).toHaveBeenCalledWith({
      apiKey: undefined,
      openaiModel: "gpt-4.1"
    });
  });

  it("allows replacing a masked saved key with a new key", async () => {
    const user = userEvent.setup();
    vi.mocked(getSettings).mockResolvedValueOnce({
      openai_api_key_configured: true,
      openai_model: "gpt-4.1"
    });

    render(<SettingsScreen />);

    const modelKeyInput = await screen.findByDisplayValue("••••••••••••");
    await user.click(modelKeyInput);
    await user.type(modelKeyInput, "replacement-key");
    await user.click(screen.getByRole("button", { name: "Save settings" }));

    expect(saveSettings).toHaveBeenCalledWith({
      apiKey: "replacement-key",
      openaiModel: "gpt-4.1"
    });
  });
});
