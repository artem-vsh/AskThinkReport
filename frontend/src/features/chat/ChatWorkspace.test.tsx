import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ChatWorkspace } from "./ChatWorkspace";

describe("ChatWorkspace", () => {
  it("renders report-focused chat, composer, and run progress", () => {
    render(<ChatWorkspace onOpenReport={() => undefined} />);

    expect(screen.getByRole("heading", { name: "Ask Think Report" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New chat" })).toBeInTheDocument();
    ["Scope", "Preview", "Analysis", "Finalization", "Reflection"].forEach((stage) => {
      expect(screen.getByText(stage)).toBeInTheDocument();
    });
    expect(screen.getByPlaceholderText("Ask about the selected workbooks")).toBeInTheDocument();
  });

  it("calls onOpenReport from the report action", async () => {
    const user = userEvent.setup();
    const onOpenReport = vi.fn();
    render(<ChatWorkspace onOpenReport={onOpenReport} />);

    await user.click(screen.getByRole("button", { name: "Open report" }));

    expect(onOpenReport).toHaveBeenCalledTimes(1);
  });
});
