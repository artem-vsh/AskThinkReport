import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LeftRail } from "./LeftRail";

describe("LeftRail", () => {
  it("labels the workbook rail tab as Sources", () => {
    render(<LeftRail />);

    expect(screen.getByRole("tab", { name: "Sources" })).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Excels" })).not.toBeInTheDocument();
  });

  it("acts as a drag-and-drop target and exposes drag-over state", () => {
    const onFilesDropped = vi.fn();
    render(<LeftRail onFilesDropped={onFilesDropped} />);

    const rail = screen.getByLabelText("Workbook navigation and upload drop target");
    expect(rail).toHaveAttribute("aria-busy", "false");

    fireEvent.dragOver(rail);

    expect(rail).toHaveAttribute("aria-busy", "true");
    expect(rail).toHaveClass("left-rail--drag-over");

    fireEvent.drop(rail, {
      dataTransfer: {
        files: [new File(["sample"], "sample.xlsx")]
      }
    });

    expect(onFilesDropped).toHaveBeenCalledTimes(1);
    expect(rail).toHaveAttribute("aria-busy", "false");
  });
});
