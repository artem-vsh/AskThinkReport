import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ChatComposer } from "./ChatComposer";

describe("ChatComposer", () => {
  it("prevents default submit, sends the message, and clears input", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn().mockResolvedValue(undefined);
    render(<ChatComposer onSend={onSend} />);

    await user.type(screen.getByPlaceholderText("Ask about the selected workbooks"), "Summarize margin risks");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(onSend).toHaveBeenCalledWith("Summarize margin risks");
    expect(screen.getByPlaceholderText("Ask about the selected workbooks")).toHaveValue("");
  });
});
