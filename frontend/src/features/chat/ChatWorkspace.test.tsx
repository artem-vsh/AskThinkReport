import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChatWorkspace } from "./ChatWorkspace";

describe("ChatWorkspace", () => {
  it("renders report-focused chat, composer, and run progress", () => {
    render(<ChatWorkspace />);

    expect(screen.getByRole("heading", { name: "Ask Think Report" })).toBeInTheDocument();
    expect(screen.getByText("Workbook ingestion")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Ask about the selected workbooks")).toBeInTheDocument();
  });
});
