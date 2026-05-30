import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteWorkbook } from "../api";
import { ExcelsTab, mapWorkbookFileToDisplay } from "./ExcelsTab";

vi.mock("../api", () => ({
  deleteWorkbook: vi.fn()
}));

describe("ExcelsTab", () => {
  const backendWorkbook = {
    id: "file-1",
    display_name: "Backend named workbook",
    structure: { sheets: [{ name: "A" }, { name: "B" }] },
    latest_version: {
      id: "version-1",
      original_filename: "backend.xlsx",
      original_path: "/tmp/backend.xlsx",
      checksum: "abc123"
    }
  };

  beforeEach(() => {
    vi.mocked(deleteWorkbook).mockReset();
    vi.mocked(deleteWorkbook).mockResolvedValue(undefined);
  });

  it("does not render demo workbook rows without backend files", () => {
    render(<ExcelsTab />);

    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.getByText("No sources uploaded")).toBeInTheDocument();
  });

  it("supports scoped checkbox rows and upload action affordance", async () => {
    const user = userEvent.setup();
    render(<ExcelsTab workbooks={[backendWorkbook]} />);

    const workbook = screen.getByRole("checkbox", { name: /Backend named workbook/i });
    expect(workbook).toBeChecked();
    expect(screen.getByText("1 source scoped")).toBeInTheDocument();

    await user.click(workbook);

    expect(workbook).not.toBeChecked();
    expect(screen.getByText("Scoped to current chat")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upload workbook" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upload workbook" }).closest(".excels-upload-row")).toBeInTheDocument();
  });

  it("deletes a workbook through the typed API before removing the row", async () => {
    const user = userEvent.setup();
    render(<ExcelsTab workbooks={[backendWorkbook]} />);

    await user.click(screen.getByRole("button", { name: "Delete source Backend named workbook" }));

    expect(deleteWorkbook).toHaveBeenCalledWith("file-1");
    expect(screen.queryByRole("checkbox", { name: /Backend named workbook/i })).not.toBeInTheDocument();
  });

  it("maps backend file summaries to display rows", () => {
    expect(mapWorkbookFileToDisplay(backendWorkbook)).toEqual({
      id: "file-1",
      name: "Backend named workbook",
      status: "uploaded",
      sheetCount: 2
    });
  });

  it("does not treat missing active as processing", () => {
    expect(
      mapWorkbookFileToDisplay({
        id: "file-2",
        display_name: "Uploaded without active flag",
        structure: { sheets: [] },
        latest_version: {
          id: "version-2",
          original_filename: "uploaded.xlsx",
          original_path: "/tmp/uploaded.xlsx",
          checksum: "def456"
        }
      }).status
    ).toBe("uploaded");
  });

  it("emits files selected from the upload control", () => {
    const onFilesSelected = vi.fn();
    render(<ExcelsTab onFilesSelected={onFilesSelected} />);

    const workbook = new File(["workbook"], "selected.xlsx");
    fireEvent.change(screen.getByLabelText("Select workbook files"), {
      target: {
        files: [workbook]
      }
    });

    expect(onFilesSelected).toHaveBeenCalledWith([workbook]);
  });
});
