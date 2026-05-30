import { beforeEach, describe, expect, it, vi } from "vitest";
import { uploadWorkbook } from "./api";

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
          active: true,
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
    expect(result.active).toBe(true);
    expect(result.structure?.sheets).toEqual([]);
    expect(result.latest_version?.original_filename).toBe("workbook.xlsx");
    expect(result.latest_version?.original_path).toBe("/tmp/workbook.xlsx");
    expect(result.latest_version?.checksum).toBe("abc123");
  });
});
