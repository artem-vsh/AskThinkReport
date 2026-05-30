import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ChatWorkspace } from "./ChatWorkspace";

describe("ChatWorkspace", () => {
  it("renders report-focused chat, composer, and run progress", () => {
    render(<ChatWorkspace onOpenReport={() => undefined} selectedChat={null} />);

    expect(screen.getByRole("heading", { name: "Ask Think Report" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New chat" })).toBeDisabled();
    ["Scope", "Preview", "Analysis", "Finalization", "Reflection"].forEach((stage) => {
      expect(screen.getByText(stage)).toBeInTheDocument();
    });
    expect(screen.getByPlaceholderText("Ask about the selected workbooks")).toBeInTheDocument();
  });

  it("calls onOpenReport from the report action", async () => {
    const user = userEvent.setup();
    const onOpenReport = vi.fn();
    render(<ChatWorkspace onOpenReport={onOpenReport} selectedChat={null} />);

    await user.click(screen.getByRole("button", { name: "Open report" }));

    expect(onOpenReport).toHaveBeenCalledTimes(1);
  });

  it("shows the selected chat and sends through the workspace handler", async () => {
    const user = userEvent.setup();
    const onSendMessage = vi.fn().mockResolvedValue(undefined);
    render(
      <ChatWorkspace
        onOpenReport={() => undefined}
        onSendMessage={onSendMessage}
        selectedChat={{
          id: "chat_1",
          workspaceId: "ws_1",
          title: "Uploaded workbook review",
          status: "active",
          updatedAt: "Today"
        }}
      />
    );

    expect(screen.getByRole("heading", { name: "Uploaded workbook review" })).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText("Ask about the selected workbooks"), "Find savings");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(onSendMessage).toHaveBeenCalledWith("Find savings");
  });

  it("uses the selected chat timestamp as the heading for generic untitled chats", () => {
    render(
      <ChatWorkspace
        onOpenReport={() => undefined}
        selectedChat={{
          id: "chat_1",
          workspaceId: "ws_1",
          title: "Untitled",
          status: "active",
          updatedAt: "2026-05-30 20:10"
        }}
      />
    );

    expect(screen.getByRole("heading", { name: "2026-05-30 20:10" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Untitled" })).not.toBeInTheDocument();
  });

  it("creates a chat from the workspace action when the app wires a handler", async () => {
    const user = userEvent.setup();
    const onCreateChat = vi.fn();
    render(<ChatWorkspace onCreateChat={onCreateChat} onOpenReport={() => undefined} selectedChat={null} />);

    await user.click(screen.getByRole("button", { name: "New chat" }));

    expect(onCreateChat).toHaveBeenCalledTimes(1);
  });

  it("allows report sending from the blank workspace so the app can create a chat", async () => {
    const user = userEvent.setup();
    const onSendMessage = vi.fn().mockResolvedValue(undefined);
    render(<ChatWorkspace onOpenReport={() => undefined} onSendMessage={onSendMessage} selectedChat={null} />);

    await user.type(screen.getByPlaceholderText("Ask about the selected workbooks"), "Find savings");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(onSendMessage).toHaveBeenCalledWith("Find savings");
  });

  it("shows the current report run status without sample report content", () => {
    render(
      <ChatWorkspace
        latestRun={{ id: "run_1", question: "Find savings", status: "preview_ready" }}
        onOpenReport={() => undefined}
        selectedChat={{ id: "chat_1", title: "Workbook triage", status: "active", updatedAt: "Today" }}
      />
    );

    expect(screen.getByText("Report ready")).toBeInTheDocument();
    expect(screen.getByText("Find savings")).toBeInTheDocument();
    expect(
      screen.queryByText("I found inconsistent period labels across three sheets. I can normalize them before drafting the margin bridge.")
    ).not.toBeInTheDocument();
  });
});
