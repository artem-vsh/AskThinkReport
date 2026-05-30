import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App", () => {
  it("renders the product shell with primary rail tabs", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "Ask Think Report" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Chats" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Excels" })).toBeInTheDocument();
  });
});
