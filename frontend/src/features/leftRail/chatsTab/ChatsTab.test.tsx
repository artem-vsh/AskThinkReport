import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChatsTab } from "./ChatsTab";

describe("ChatsTab", () => {
  it("renders report conversations with status context", () => {
    render(<ChatsTab />);

    expect(screen.getByText("Workbook triage")).toBeInTheDocument();
    expect(screen.getByText("Ready for follow-up")).toBeInTheDocument();
  });
});
