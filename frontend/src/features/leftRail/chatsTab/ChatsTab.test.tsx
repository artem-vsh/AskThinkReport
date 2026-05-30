import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ChatsTab } from "./ChatsTab";

describe("ChatsTab", () => {
  it("does not render sample chats when no persisted chats are provided", () => {
    render(<ChatsTab />);

    expect(screen.queryByText("Workbook triage")).not.toBeInTheDocument();
    expect(screen.getByText("No chats yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create chat" })).toBeDisabled();
  });

  it("renders persisted chat summaries with status context", () => {
    render(
      <ChatsTab
        chats={[
          {
            id: "chat_1",
            workspaceId: "ws_1",
            title: "Uploaded workbook review",
            status: "active",
            updatedAt: "2026-05-30T20:00:00Z"
          }
        ]}
        onCreateChat={() => undefined}
      />
    );

    expect(screen.getByRole("button", { name: "Open chat Uploaded workbook review" })).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
  });

  it("uses the chat timestamp as the visible title for generic untitled chats", () => {
    render(
      <ChatsTab
        chats={[
          {
            id: "chat_1",
            workspaceId: "ws_1",
            title: "Untitled",
            status: "active",
            updatedAt: "2026-05-30 20:10"
          }
        ]}
        onSelectChat={() => undefined}
      />
    );

    const chatButton = screen.getByRole("button", { name: "Open chat 2026-05-30 20:10" });

    expect(chatButton).toBeInTheDocument();
    expect(chatButton.querySelector(".rail-row__title")).toHaveTextContent("2026-05-30 20:10");
    expect(chatButton.querySelector(".rail-row__meta")).not.toBeInTheDocument();
    expect(screen.queryByText("Untitled")).not.toBeInTheDocument();
  });

  it("selects a chat row", async () => {
    const user = userEvent.setup();
    const onSelectChat = vi.fn();
    render(
      <ChatsTab
        chats={[
          {
            id: "chat_1",
            workspaceId: "ws_1",
            title: "Uploaded workbook review",
            status: "active",
            updatedAt: "Today"
          }
        ]}
        onSelectChat={onSelectChat}
        selectedChatId={null}
      />
    );

    await user.click(screen.getByRole("button", { name: "Open chat Uploaded workbook review" }));

    expect(onSelectChat).toHaveBeenCalledWith("chat_1");
  });
});
