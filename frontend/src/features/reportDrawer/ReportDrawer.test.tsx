import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReportDrawer } from "./ReportDrawer";
import { getReportMarkdown, listReportVersions } from "./api";

vi.mock("./api", () => ({
  listReportVersions: vi.fn(),
  getReportMarkdown: vi.fn()
}));

describe("ReportDrawer", () => {
  beforeEach(() => {
    vi.mocked(listReportVersions).mockResolvedValue([
      { id: "v1", label: "Draft v1", createdAt: "2026-05-29" },
      { id: "v2", label: "Draft v2", createdAt: "2026-05-30" }
    ]);
    vi.mocked(getReportMarkdown).mockImplementation(async (_reportId, versionId) => ({
      markdown:
        versionId === "v2"
          ? "# Updated report\n\nSecond version"
          : "# Margin bridge report\n\n![Workbook chart preview](https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80)"
    }));
  });

  it("renders markdown, image URLs, and a version picker in a drawer", () => {
    render(<ReportDrawer isOpen onClose={() => undefined} />);

    expect(screen.getByRole("dialog", { name: "Report preview" })).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("combobox", { name: "Report version" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Margin bridge report" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Workbook chart preview" })).toHaveAttribute("src", expect.stringContaining("images.unsplash.com"));
  });

  it("shows analysis status while a report is still running", () => {
    render(<ReportDrawer analysisStatus="analyzing" isOpen onClose={() => undefined} />);

    expect(screen.getByText("Analysis is still running")).toBeInTheDocument();
    expect(screen.getByText("Analyzing")).toBeInTheDocument();
  });

  it("loads versions and markdown when a report id exists and updates on version change", async () => {
    const user = userEvent.setup();
    render(<ReportDrawer isOpen onClose={() => undefined} reportId="run-1" />);

    expect(await screen.findByRole("heading", { name: "Margin bridge report" })).toBeInTheDocument();
    expect(listReportVersions).toHaveBeenCalledWith("run-1");
    expect(getReportMarkdown).toHaveBeenCalledWith("run-1", "v1");

    await user.selectOptions(screen.getByRole("combobox", { name: "Report version" }), "v2");

    expect(await screen.findByRole("heading", { name: "Updated report" })).toBeInTheDocument();
    expect(getReportMarkdown).toHaveBeenCalledWith("run-1", "v2");
  });

  it("closes with the close button and Escape", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<ReportDrawer isOpen onClose={onClose} />);

    await user.click(screen.getByRole("button", { name: "Close report" }));
    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
