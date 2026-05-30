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

export type WorkbookStructure = {
  sheets?: Array<unknown>;
  [key: string]: unknown;
};

export type FileVersionSummary = {
  id: string;
  status: "uploaded" | "scoped" | "processing" | "parsed" | "failed" | string;
  structure?: WorkbookStructure | null;
};

export type WorkbookFile = {
  id: string;
  display_name: string;
  latest_version?: FileVersionSummary | null;
  structure?: WorkbookStructure | null;
};

export type WorkbookDisplay = {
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
  run_id: string;
  version: number;
  kind: string;
  path: string;
  source_refs_json: unknown;
  status: string;
};

export type SettingsPayload = {
  modelKey: string;
  testModel: string;
  keepLocal: boolean;
};
