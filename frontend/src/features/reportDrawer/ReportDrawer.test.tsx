import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ReportDrawer } from "./ReportDrawer";

describe("ReportDrawer", () => {
  it("renders markdown, image URLs, and a version picker in a drawer", () => {
    render(<ReportDrawer isOpen onClose={() => undefined} />);

    expect(screen.getByRole("dialog", { name: "Report preview" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Report version" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Margin bridge report" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Workbook chart preview" })).toHaveAttribute("src", expect.stringContaining("images.unsplash.com"));
  });

  it("shows analysis status while a report is still running", () => {
    render(<ReportDrawer analysisStatus="analyzing" isOpen onClose={() => undefined} />);

    expect(screen.getByText("Analysis is still running")).toBeInTheDocument();
    expect(screen.getByText("Analyzing")).toBeInTheDocument();
  });
});
