import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App", () => {
  it("renders the product shell with primary rail tabs", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "Ask Think Report" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Chats" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Excels" })).toBeInTheDocument();
  });

  it("opens the report drawer from the chat workspace action", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.queryByRole("dialog", { name: "Report preview" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Open report" }));

    expect(screen.getByRole("dialog", { name: "Report preview" })).toBeInTheDocument();
  });
});
