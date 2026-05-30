import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { IngestScreen } from "./IngestScreen";

describe("IngestScreen", () => {
  it("renders ingestion questions and workbook preparation state", () => {
    render(<IngestScreen />);

    expect(screen.getByRole("heading", { name: "Ingest workbook" })).toBeInTheDocument();
    expect(screen.getByText("Question queue")).toBeInTheDocument();
    expect(screen.getByText("Which sheets should define the reporting scope?")).toBeInTheDocument();
  });
});
