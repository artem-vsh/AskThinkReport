import { beforeEach, describe, expect, it, vi } from "vitest";
import { createChat, deleteWorkbook, formatChatTimestamp, uploadWorkbook } from "./api";

describe("left rail API", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          id: "file-1",
          display_name: "Uploaded workbook",
          structure: { sheets: [] },
          latest_version: {
            id: "version-1",
            original_filename: "workbook.xlsx",
            original_path: "/tmp/workbook.xlsx",
            checksum: "abc123"
          }
        })
      })
    );
  });

  it("uploads multipart files and returns backend-shaped file summaries", async () => {
    const result = await uploadWorkbook(new File(["workbook"], "workbook.xlsx"));

    expect(fetch).toHaveBeenCalledWith(
      "/api/files",
      expect.objectContaining({
        method: "POST",
        body: expect.any(FormData)
      })
    );
    expect(result.display_name).toBe("Uploaded workbook");
    expect(result.structure?.sheets).toEqual([]);
    expect(result.latest_version?.original_filename).toBe("workbook.xlsx");
    expect(result.latest_version?.original_path).toBe("/tmp/workbook.xlsx");
    expect(result.latest_version?.checksum).toBe("abc123");
  });

  it("creates a persisted chat through the typed API and maps backend fields", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        id: "chat_1",
        workspace_id: "ws_1",
        title: "Untitled",
        status: "active",
        updated_at: "2026-05-30T20:00:00Z"
      })
    } as Response);

    const result = await createChat("Untitled");

    expect(fetch).toHaveBeenCalledWith(
      "/api/chats",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ title: "Untitled" })
      })
    );
    expect(result).toEqual({
      id: "chat_1",
      workspaceId: "ws_1",
      title: "Untitled",
      status: "active",
      updatedAt: "2026-05-30 20:00"
    });
  });

  it("deletes a workbook through the typed files API", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      status: 204,
      json: async () => undefined
    } as Response);

    await deleteWorkbook("file-1");

    expect(fetch).toHaveBeenCalledWith(
      "/api/files/file-1",
      expect.objectContaining({
        method: "DELETE"
      })
    );
  });

  it("formats chat timestamps to minutes without seconds or fractional precision", () => {
    expect(formatChatTimestamp("2026-05-30T20:00:03.123456+00:00")).toBe("2026-05-30 20:00");
    expect(formatChatTimestamp("2026-05-30 20:00:03")).toBe("2026-05-30 20:00");
  });
});
