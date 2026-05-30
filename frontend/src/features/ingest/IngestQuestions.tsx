import { answerIngestQuestion, getIngestQuestions } from "./api";

const questions = [
  "Which sheets should define the reporting scope?",
  "Should hidden tabs be included in source review?",
  "Which period column is authoritative?"
];

export function IngestQuestions() {
  void answerIngestQuestion;
  void getIngestQuestions;

  return (
    <section className="workflow-panel">
      <h2>Question queue</h2>
      <div className="question-list">
        {questions.map((question) => (
          <label className="question-row" key={question}>
            <span>{question}</span>
            <input aria-label={`Answer: ${question}`} placeholder="Type guidance" />
          </label>
        ))}
      </div>
    </section>
  );
}
