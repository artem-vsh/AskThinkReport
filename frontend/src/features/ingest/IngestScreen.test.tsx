import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { answerIngestQuestion } from "./api";
import { IngestQuestions } from "./IngestQuestions";
import { IngestScreen } from "./IngestScreen";

vi.mock("./api", () => ({
  answerIngestQuestion: vi.fn()
}));

describe("IngestScreen", () => {
  it("renders an empty backend-backed question queue instead of fallback prompts", () => {
    render(<IngestScreen />);

    expect(screen.getByRole("heading", { name: "Ingest workbook" })).toBeInTheDocument();
    expect(screen.getByText("Question queue")).toBeInTheDocument();
    expect(screen.getByText("Waiting for workbook questions.")).toBeInTheDocument();
    expect(screen.queryByText("Which sheets should define the reporting scope?")).not.toBeInTheDocument();
  });

  it("saves analyst answers through the ingest API and reflects persisted status", async () => {
    vi.mocked(answerIngestQuestion).mockResolvedValue({
      id: "q_1",
      file_version_id: "filever_1",
      question_text: "Which month drives revenue?",
      kind: "free_text",
      options: [],
      status: "answered",
      answer_text: "May actuals"
    });

    render(
      <IngestQuestions
        questions={[
          {
            id: "q_1",
            file_version_id: "filever_1",
            question_text: "Which month drives revenue?",
            kind: "free_text",
            options: [],
            status: "open",
            answer_text: null
          }
        ]}
      />
    );

    await userEvent.type(screen.getByLabelText("Answer: Which month drives revenue?"), "May actuals");
    await userEvent.click(screen.getByRole("button", { name: "Save answer for Which month drives revenue?" }));

    expect(answerIngestQuestion).toHaveBeenCalledWith("q_1", "May actuals");
    await waitFor(() => expect(screen.getByText("Saved")).toBeInTheDocument());
  });
});
