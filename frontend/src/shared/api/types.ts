export type ApiErrorPayload = {
  message: string;
  status: number;
};

export type ChatSummary = {
  id: string;
  title: string;
  status: "draft" | "running" | "ready";
  updatedAt: string;
};

export type WorkbookFile = {
  id: string;
  name: string;
  status: "uploaded" | "scoped" | "processing";
  sheetCount: number;
};

export type IngestQuestion = {
  id: string;
  prompt: string;
  status: "open" | "answered";
};

export type ReportVersion = {
  id: string;
  label: string;
  createdAt: string;
};

export type SettingsPayload = {
  modelKey: string;
  testModel: string;
  keepLocal: boolean;
};
