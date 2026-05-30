import { useEffect, useState } from "react";
import type { IngestQuestion } from "../../shared/api/types";
import { answerIngestQuestion } from "./api";

type IngestQuestionsProps = {
  questions?: IngestQuestion[];
};

const emptyQuestions: IngestQuestion[] = [];

type SaveState = {
  error: string | null;
  saving: boolean;
};

export function IngestQuestions({ questions = emptyQuestions }: IngestQuestionsProps) {
  const [questionRows, setQuestionRows] = useState<IngestQuestion[]>(questions);
  const [answers, setAnswers] = useState<Record<string, string>>(() => getInitialAnswers(questions));
  const [saveStates, setSaveStates] = useState<Record<string, SaveState>>({});

  useEffect(() => {
    setQuestionRows(questions);
    setAnswers(getInitialAnswers(questions));
    setSaveStates({});
  }, [questions]);

  async function saveAnswer(question: IngestQuestion) {
    const answer = (answers[question.id] ?? "").trim();
    if (!answer) {
      setSaveStates((current) => ({
        ...current,
        [question.id]: { error: "Enter guidance before saving.", saving: false }
      }));
      return;
    }

    setSaveStates((current) => ({ ...current, [question.id]: { error: null, saving: true } }));
    try {
      const updated = await answerIngestQuestion(question.id, answer);
      setQuestionRows((current) => current.map((row) => (row.id === updated.id ? updated : row)));
      setAnswers((current) => ({ ...current, [updated.id]: updated.answer_text ?? "" }));
      setSaveStates((current) => ({ ...current, [question.id]: { error: null, saving: false } }));
    } catch (error) {
      setSaveStates((current) => ({
        ...current,
        [question.id]: {
          error: error instanceof Error ? error.message : "Answer could not be saved.",
          saving: false
        }
      }));
    }
  }

  return (
    <section className="workflow-panel">
      <h2>Question queue</h2>
      <div className="question-list">
        {questionRows.length === 0 ? (
          <div className="empty-state">Waiting for workbook questions.</div>
        ) : (
          questionRows.map((question) => {
            const saveState = saveStates[question.id] ?? { error: null, saving: false };
            const answer = answers[question.id] ?? "";
            const isUnchanged = answer.trim() === (question.answer_text ?? "").trim();
            const canSave = answer.trim().length > 0 && !isUnchanged && !saveState.saving;

            return (
              <div className="question-row" key={question.id}>
                <label>
                  <span>{question.question_text}</span>
                  {question.kind === "single_select" && question.options.length > 0 ? (
                    <select
                      aria-label={`Answer: ${question.question_text}`}
                      onChange={(event) =>
                        setAnswers((current) => ({ ...current, [question.id]: event.target.value }))
                      }
                      value={answer}
                    >
                      <option value="">Select guidance</option>
                      {question.options.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <textarea
                      aria-label={`Answer: ${question.question_text}`}
                      onChange={(event) =>
                        setAnswers((current) => ({ ...current, [question.id]: event.target.value }))
                      }
                      placeholder="Type guidance"
                      rows={2}
                      value={answer}
                    />
                  )}
                </label>
                <div className="question-row__actions">
                  <button
                    aria-label={`Save answer for ${question.question_text}`}
                    className="secondary-button secondary-button--quiet"
                    disabled={!canSave}
                    onClick={() => void saveAnswer(question)}
                    title={
                      saveState.saving
                        ? "Saving answer"
                        : canSave
                          ? "Save answer"
                          : "Enter new guidance before saving"
                    }
                    type="button"
                  >
                    {saveState.saving ? "Saving" : "Save answer"}
                  </button>
                  <span className="question-row__status">
                    {saveState.error ?? (question.status === "answered" ? "Saved" : "Needs answer")}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

function getInitialAnswers(questions: IngestQuestion[]) {
  return Object.fromEntries(questions.map((question) => [question.id, question.answer_text ?? ""]));
}
