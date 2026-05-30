export type ApiErrorPayload = {
  message: string;
  status: number;
};

export type ChatSummary = {
  id: string;
  workspaceId: string;
  title: string;
  status: string;
  updatedAt: string;
};

export type WorkbookStructure = {
  sheets?: Array<unknown>;
  [key: string]: unknown;
};

export type FileVersionSummary = {
  id: string;
  original_filename: string;
  original_path: string;
  checksum: string;
};

export type WorkbookFile = {
  id: string;
  display_name: string;
  structure?: WorkbookStructure | null;
  latest_version?: FileVersionSummary | null;
  status?: string | null;
};

export type WorkbookDisplay = {
  id: string;
  name: string;
  status: "uploaded" | "scoped" | "processing";
  sheetCount: number;
};

export type IngestQuestion = {
  id: string;
  file_version_id: string;
  question_text: string;
  kind: string;
  options: string[];
  status: "open" | "answered";
  answer_text: string | null;
};

export type IngestJobSummary = {
  id: string;
  file_version_id: string;
  status: string;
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

export type ReportRun = {
  id: string;
  workspace_id: string;
  chat_id: string | null;
  question: string;
  status: string;
};
