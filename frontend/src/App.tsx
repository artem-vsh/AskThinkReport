import { useEffect, useState } from "react";
import { listReportRuns, startReportRun } from "./features/chat/api";
import { ChatWorkspace, type ChatReportRun } from "./features/chat/ChatWorkspace";
import { pollIngestQuestions, startIngest } from "./features/ingest/api";
import { IngestScreen, type IngestWorkflowStatus } from "./features/ingest/IngestScreen";
import { LeftRail } from "./features/leftRail/LeftRail";
import { createChat, listChats, listWorkbookFiles, uploadWorkbook } from "./features/leftRail/api";
import { ReportDrawer } from "./features/reportDrawer/ReportDrawer";
import { SettingsScreen } from "./features/settings/SettingsScreen";
import type { ChatSummary, IngestJobSummary, IngestQuestion, ReportRun, WorkbookFile } from "./shared/api/types";
import "./styles.css";

export default function App() {
  const [isReportOpen, setReportOpen] = useState(false);
  const [activeScreen, setActiveScreen] = useState<"chat" | "ingest" | "settings">("chat");
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [latestRun, setLatestRun] = useState<ChatReportRun | null>(null);
  const [isSendingReport, setSendingReport] = useState(false);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [workbookFiles, setWorkbookFiles] = useState<WorkbookFile[]>([]);
  const [ingestState, setIngestState] = useState<{
    error: string | null;
    fileName: string;
    job: IngestJobSummary | null;
    questions: IngestQuestion[];
    status: IngestWorkflowStatus;
    workbook: WorkbookFile | null;
  }>({
    error: null,
    fileName: "",
    job: null,
    questions: [],
    status: "idle",
    workbook: null
  });

  useEffect(() => {
    let isActive = true;

    listChats()
      .then((persistedChats) => {
        if (!isActive) {
          return;
        }
        setChats(persistedChats);
        setSelectedChatId((current) => current ?? persistedChats[0]?.id ?? null);
      })
      .catch(() => undefined);

    listWorkbookFiles()
      .then((files) => {
        if (isActive && files.length > 0) {
          setWorkbookFiles(files);
        }
      })
      .catch(() => undefined);

    return () => {
      isActive = false;
    };
  }, []);

  const selectedChat = chats.find((chat) => chat.id === selectedChatId) ?? null;

  useEffect(() => {
    let isActive = true;

    if (!selectedChatId) {
      setLatestRun(null);
      return () => {
        isActive = false;
      };
    }

    setLatestRun((current) => (current?.chatId === selectedChatId ? current : null));

    if (isSendingReport) {
      return () => {
        isActive = false;
      };
    }

    listReportRuns(selectedChatId)
      .then((runs) => {
        if (!isActive) {
          return;
        }
        setLatestRun((current) => {
          if (current?.chatId === selectedChatId && isRunActive(current.status)) {
            return current;
          }
          if (runs[0]) {
            return mapReportRun(runs[0]);
          }
          return current?.chatId === selectedChatId ? current : null;
        });
      })
      .catch(() => {
        if (!isActive) {
          return;
        }
        setLatestRun((current) => {
          if (current?.chatId === selectedChatId && isRunActive(current.status)) {
            return current;
          }
          return null;
        });
      });

    return () => {
      isActive = false;
    };
  }, [isSendingReport, selectedChatId]);

  async function createPersistedChat() {
    const chat = await createChat("Untitled");
    setChats((current) => [chat, ...current.filter((item) => item.id !== chat.id)]);
    setSelectedChatId(chat.id);
    setActiveScreen("chat");
    return chat;
  }

  async function handleCreateChat() {
    await createPersistedChat();
  }

  async function handleSendMessage(message: string) {
    setSendingReport(true);
    try {
      const chat = selectedChat ?? (await createPersistedChat());
      setLatestRun({ chatId: chat.id, question: message, status: "running" });
      const run = await startReportRun({ chatId: chat.id, question: message });
      setLatestRun(mapReportRun(run));
      setReportOpen(true);
    } catch {
      setLatestRun({ chatId: selectedChat?.id ?? null, question: message, status: "failed" });
    } finally {
      setSendingReport(false);
    }
  }

  async function handleWorkbookFiles(files: File[]) {
    const workbookFile = files.find((file) => /\.(xlsx|xlsm|xls)$/i.test(file.name));
    if (!workbookFile) {
      setActiveScreen("ingest");
      setIngestState({
        error: "Drop an Excel workbook with .xlsx, .xlsm, or .xls extension.",
        fileName: "",
        job: null,
        questions: [],
        status: "failed",
        workbook: null
      });
      return;
    }

    setActiveScreen("ingest");
    setIngestState({
      error: null,
      fileName: workbookFile.name,
      job: null,
      questions: [],
      status: "uploading",
      workbook: null
    });

    try {
      const uploadedWorkbook = await uploadWorkbook(workbookFile);
      setWorkbookFiles((current) => [uploadedWorkbook, ...current.filter((item) => item.id !== uploadedWorkbook.id)]);

      const fileVersionId = uploadedWorkbook.latest_version?.id;
      if (!fileVersionId) {
        throw new Error("Uploaded workbook did not return a file version.");
      }

      setIngestState((current) => ({
        ...current,
        fileName: uploadedWorkbook.display_name,
        status: "starting",
        workbook: uploadedWorkbook
      }));

      await startIngest(fileVersionId);
      const { job, questions } = await pollIngestQuestions(fileVersionId);
      setIngestState({
        error: null,
        fileName: uploadedWorkbook.display_name,
        job,
        questions,
        status: job.status === "failed" ? "failed" : "completed",
        workbook: uploadedWorkbook
      });
    } catch (error) {
      setIngestState((current) => ({
        ...current,
        error: error instanceof Error ? error.message : "Workbook ingest failed.",
        status: "failed"
      }));
    }
  }

  return (
    <div className="app-shell">
      <LeftRail
        chats={chats}
        onCreateChat={handleCreateChat}
        onFilesDropped={handleWorkbookFiles}
        onFilesSelected={handleWorkbookFiles}
        onOpenSettings={() => setActiveScreen("settings")}
        onSelectChat={(chatId) => {
          setSelectedChatId(chatId);
          setActiveScreen("chat");
        }}
        selectedChatId={selectedChatId}
        workbooks={workbookFiles}
      />
      {activeScreen === "settings" ? (
        <SettingsScreen onBack={() => setActiveScreen("chat")} />
      ) : activeScreen === "ingest" ? (
        <IngestScreen
          error={ingestState.error}
          fileName={ingestState.fileName}
          onBack={() => setActiveScreen("chat")}
          questions={ingestState.questions}
          status={ingestState.status}
          workbook={ingestState.workbook}
        />
      ) : (
        <ChatWorkspace
          isSending={isSendingReport}
          latestRun={latestRun?.chatId === selectedChat?.id ? latestRun : null}
          onCreateChat={handleCreateChat}
          onOpenReport={() => setReportOpen(true)}
          onSendMessage={handleSendMessage}
          selectedChat={selectedChat}
        />
      )}
      <ReportDrawer
        analysisStatus={isRunActive(latestRun?.status) ? "analyzing" : latestRun?.id ? "ready" : "idle"}
        isOpen={isReportOpen}
        onClose={() => setReportOpen(false)}
        reportId={latestRun?.id}
      />
    </div>
  );
}

function mapReportRun(run: ReportRun): ChatReportRun {
  return {
    chatId: run.chat_id,
    id: run.id,
    question: run.question,
    status: run.status
  };
}

function isRunActive(status?: string) {
  return Boolean(status && !["preview_ready", "ready", "complete", "completed", "failed"].includes(status));
}
