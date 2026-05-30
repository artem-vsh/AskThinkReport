import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ExcelsTab, mapWorkbookFileToDisplay } from "./ExcelsTab";

describe("ExcelsTab", () => {
  it("supports scoped checkbox rows and upload action affordance", async () => {
    const user = userEvent.setup();
    render(<ExcelsTab />);

    const workbook = screen.getByRole("checkbox", { name: /North America messy workbook/i });
    expect(workbook).not.toBeChecked();
    expect(screen.getByText("Scoped to current chat")).toBeInTheDocument();

    await user.click(workbook);

    expect(workbook).toBeChecked();
    expect(screen.getByText("1 workbook scoped")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upload workbook" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upload workbook" }).closest(".excels-upload-row")).toBeInTheDocument();
  });

  it("maps backend file summaries to display rows", () => {
    expect(
      mapWorkbookFileToDisplay({
        id: "file-1",
        display_name: "Backend named workbook",
        latest_version: {
          id: "version-1",
          status: "parsed",
          structure: { sheets: [{ name: "A" }, { name: "B" }] }
        }
      })
    ).toEqual({
      id: "file-1",
      name: "Backend named workbook",
      status: "uploaded",
      sheetCount: 2
    });
  });
});
