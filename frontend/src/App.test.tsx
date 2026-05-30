import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { listReportRuns, startReportRun } from "./features/chat/api";
import { pollIngestQuestions, startIngest } from "./features/ingest/api";
import { createChat, deleteWorkbook, listChats, listWorkbookFiles, uploadWorkbook } from "./features/leftRail/api";
import { getReportMarkdown, listReportVersions } from "./features/reportDrawer/api";
import { getSettings, saveSettings, testModelConnection } from "./features/settings/api";

vi.mock("./features/leftRail/api", () => ({
  createChat: vi.fn(),
  deleteWorkbook: vi.fn(),
  listChats: vi.fn(),
  listWorkbookFiles: vi.fn(),
  uploadWorkbook: vi.fn()
}));

vi.mock("./features/chat/api", () => ({
  listReportRuns: vi.fn(),
  startReportRun: vi.fn()
}));

vi.mock("./features/reportDrawer/api", () => ({
  getReportMarkdown: vi.fn(),
  listReportVersions: vi.fn()
}));

vi.mock("./features/ingest/api", () => ({
  pollIngestQuestions: vi.fn(),
  startIngest: vi.fn()
}));

vi.mock("./features/settings/api", () => ({
  getSettings: vi.fn(),
  saveSettings: vi.fn(),
  testModelConnection: vi.fn()
}));

const uploadedWorkbook = {
  id: "file_1",
  display_name: "Bloomberg-Practice-Template.xlsx",
  status: "uploaded",
  latest_version: {
    id: "filever_1",
    original_filename: "Bloomberg-Practice-Template.xlsx",
    original_path: "files/file_1/versions/filever_1/original.xlsx",
    checksum: "checksum"
  },
  structure: {
    sheets: [{ name: "Practice" }]
  }
};

const savedChat = {
  id: "chat_1",
  workspaceId: "ws_1",
  title: "Workbook triage",
  status: "active",
  updatedAt: "2026-05-30 20:00"
};

const createdChat = {
  id: "chat_2",
  workspaceId: "ws_1",
  title: "Untitled",
  status: "active",
  updatedAt: "2026-05-30 20:10"
};

describe("App", () => {
  beforeEach(() => {
    vi.mocked(createChat).mockReset();
    vi.mocked(deleteWorkbook).mockReset();
    vi.mocked(listChats).mockReset();
    vi.mocked(listWorkbookFiles).mockReset();
    vi.mocked(listReportVersions).mockReset();
    vi.mocked(getReportMarkdown).mockReset();
    vi.mocked(listReportRuns).mockReset();
    vi.mocked(startReportRun).mockReset();
    vi.mocked(uploadWorkbook).mockReset();
    vi.mocked(startIngest).mockReset();
    vi.mocked(pollIngestQuestions).mockReset();
    vi.mocked(getSettings).mockReset();
    vi.mocked(saveSettings).mockReset();
    vi.mocked(testModelConnection).mockReset();
    vi.mocked(createChat).mockResolvedValue(savedChat);
    vi.mocked(deleteWorkbook).mockResolvedValue(undefined);
    vi.mocked(listChats).mockResolvedValue([savedChat]);
    vi.mocked(listWorkbookFiles).mockResolvedValue([]);
    vi.mocked(listReportRuns).mockResolvedValue([]);
    vi.mocked(startReportRun).mockResolvedValue({
      id: "run_1",
      workspace_id: "ws_1",
      chat_id: "chat_1",
      question: "Find savings",
      status: "preview_ready"
    });
    vi.mocked(listReportVersions).mockResolvedValue([
      {
        id: "version_1",
        run_id: "run_1",
        version: 1,
        kind: "preview",
        path: "runs/run_1/versions/preview_v1.md",
        source_refs_json: [{ file_version_id: "filever_1" }],
        status: "ready"
      }
    ]);
    vi.mocked(getReportMarkdown).mockResolvedValue({
      markdown: "# Real generated report\n\nRevenue improved with workbook-backed citations."
    });
    vi.mocked(uploadWorkbook).mockResolvedValue(uploadedWorkbook);
    vi.mocked(startIngest).mockResolvedValue({
      id: "ingestjob_1",
      file_version_id: "filever_1",
      status: "completed"
    });
    vi.mocked(pollIngestQuestions).mockResolvedValue({
      job: {
        id: "ingestjob_1",
        file_version_id: "filever_1",
        status: "completed"
      },
      questions: [
        {
          id: "q_1",
          file_version_id: "filever_1",
          question_text: "Which Bloomberg field should define the price?",
          kind: "free_text",
          options: [],
          status: "open",
          answer_text: null
        }
      ]
    });
    vi.mocked(getSettings).mockResolvedValue({
      openai_api_key_configured: false,
      openai_model: "gpt-5.5"
    });
    vi.mocked(saveSettings).mockResolvedValue({
      openai_api_key_configured: true,
      openai_model: "gpt-5.5"
    });
    vi.mocked(testModelConnection).mockResolvedValue({ ok: true, output_text: "Connected" });
  });

  it("renders the product shell with primary rail tabs", async () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "Ask Think Report" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Chats" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Sources" })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Open chat Workbook triage" })).toBeInTheDocument();
  });

  it("opens the report drawer from the chat workspace action", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.queryByRole("dialog", { name: "Report preview" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Open report" }));

    expect(screen.getByRole("dialog", { name: "Report preview" })).toBeInTheDocument();
  });

  it("opens settings from the shell", async () => {
    render(<App />);

    await userEvent.click(screen.getByRole("button", { name: "Open settings" }));

    expect(await screen.findByRole("heading", { name: "Settings" })).toBeInTheDocument();
    expect(screen.getByLabelText("Model key")).toBeInTheDocument();
    expect(screen.getByLabelText("Target OpenAI model")).toBeInTheDocument();
  });

  it("selects an existing chat from the rail", async () => {
    render(<App />);

    await userEvent.click(await screen.findByRole("button", { name: "Open chat Workbook triage" }));

    expect(screen.getByRole("heading", { name: "Workbook triage" })).toBeInTheDocument();
  });

  it("creates a persisted chat from the rail and exposes it to the workspace", async () => {
    vi.mocked(createChat).mockResolvedValueOnce(createdChat);
    render(<App />);

    await userEvent.click(await screen.findByRole("button", { name: "Create chat" }));

    expect(createChat).toHaveBeenCalledWith("Untitled");
    expect(await screen.findByRole("heading", { name: "2026-05-30 20:10" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open chat 2026-05-30 20:10" })).toHaveAttribute("aria-pressed", "true");
  });

  it("sends a chat prompt through the report run API", async () => {
    render(<App />);

    await screen.findByRole("heading", { name: "Workbook triage" });
    await userEvent.type(screen.getByPlaceholderText("Ask about the selected workbooks"), "Find savings");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(startReportRun).toHaveBeenCalledWith({ chatId: "chat_1", question: "Find savings" });
  });

  it("shows run state and opens the latest generated report from the drawer", async () => {
    render(<App />);

    await screen.findByRole("heading", { name: "Workbook triage" });
    await userEvent.type(screen.getByPlaceholderText("Ask about the selected workbooks"), "Find savings");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByText("Report ready")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Open report" }));

    expect(await screen.findByRole("heading", { name: "Real generated report" })).toBeInTheDocument();
    expect(listReportVersions).toHaveBeenCalledWith("run_1");
    expect(getReportMarkdown).toHaveBeenCalledWith("version_1");
  });

  it("restores the latest persisted report for the selected chat after refresh", async () => {
    vi.mocked(listReportRuns).mockResolvedValueOnce([
      {
        id: "run_saved",
        workspace_id: "ws_1",
        chat_id: "chat_1",
        question: "Saved report question",
        status: "preview_ready"
      }
    ]);
    vi.mocked(listReportVersions).mockResolvedValueOnce([
      {
        id: "version_saved",
        run_id: "run_saved",
        version: 1,
        kind: "preview",
        path: "runs/run_saved/versions/preview_v1.md",
        source_refs_json: [{ file_version_id: "filever_1" }],
        status: "ready"
      }
    ]);
    vi.mocked(getReportMarkdown).mockResolvedValueOnce({
      markdown: "# Restored generated report\n\nThis was loaded from the persisted report run."
    });
    render(<App />);

    expect(await screen.findByText("Saved report question")).toBeInTheDocument();
    expect(screen.getByText("Report ready")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Open report" }));

    expect(await screen.findByRole("heading", { name: "Restored generated report" })).toBeInTheDocument();
    expect(listReportRuns).toHaveBeenCalledWith("chat_1");
    expect(listReportVersions).toHaveBeenCalledWith("run_saved");
    expect(getReportMarkdown).toHaveBeenCalledWith("version_saved");
  });

  it("shows a failed report state when the report run API rejects", async () => {
    vi.mocked(startReportRun).mockRejectedValueOnce(new Error("OpenAI key missing"));
    render(<App />);

    await screen.findByRole("heading", { name: "Workbook triage" });
    await userEvent.type(screen.getByPlaceholderText("Ask about the selected workbooks"), "Find savings");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByText("Report failed")).toBeInTheDocument();
  });

  it("creates a persisted chat before sending from an empty workspace", async () => {
    vi.mocked(listChats).mockResolvedValue([]);
    vi.mocked(createChat).mockResolvedValueOnce(createdChat);
    render(<App />);

    await screen.findByText("No chats yet");
    await userEvent.type(screen.getByPlaceholderText("Ask about the selected workbooks"), "Find savings");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(createChat).toHaveBeenCalledWith("Untitled");
    expect(startReportRun).toHaveBeenCalledWith({ chatId: "chat_2", question: "Find savings" });
  });

  it("loads persisted workbooks into the Sources rail", async () => {
    vi.mocked(listWorkbookFiles).mockResolvedValue([uploadedWorkbook]);
    render(<App />);

    await userEvent.click(screen.getByRole("tab", { name: "Sources" }));

    expect(await screen.findByRole("checkbox", { name: "Bloomberg-Practice-Template.xlsx" })).toBeInTheDocument();
  });

  it("uploads a dropped workbook and opens its ingest workflow", async () => {
    render(<App />);

    const workbook = new File(["workbook"], "Bloomberg-Practice-Template.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    });
    fireEvent.drop(screen.getByLabelText("Workbook navigation and upload drop target"), {
      dataTransfer: {
        files: [workbook]
      }
    });

    await waitFor(() => expect(uploadWorkbook).toHaveBeenCalledWith(workbook));
    expect(startIngest).toHaveBeenCalledWith("filever_1");
    expect(pollIngestQuestions).toHaveBeenCalledWith("filever_1");
    expect(await screen.findByRole("heading", { name: "Ingest workbook" })).toBeInTheDocument();
    expect(screen.getAllByText("Bloomberg-Practice-Template.xlsx").length).toBeGreaterThan(0);
    expect(await screen.findByText("Which Bloomberg field should define the price?")).toBeInTheDocument();
  });
});
