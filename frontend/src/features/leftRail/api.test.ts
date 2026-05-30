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
          latest_version: {
            id: "version-1",
            status: "uploaded",
            structure: { sheets: [] }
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
    expect(result.latest_version?.status).toBe("uploaded");
  });
});
