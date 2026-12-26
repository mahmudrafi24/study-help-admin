import { useRef, useState } from "react";
import { api } from "./api";

const letters = ["A", "B", "C", "D"];
export default function Editor({ exam, onError }) {
  const [questions, setQuestions] = useState(() =>
    (exam?.questions ?? [{}]).map((question, key) => ({ question, key })),
  );
  const nextKey = useRef(questions.length);
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const deleting = event.nativeEvent.submitter?.id === "delete";
    if (
      deleting &&
      !confirm(
        "Delete this exam from the bank? Existing attempts and results will be preserved.",
      )
    )
      return;
    setBusy(true);
    try {
      const path = "/admin/exams";
      if (deleting)
        await api(
          path + "/" + exam.id + "?revision=" + exam.revision,
          "DELETE",
        );
      else {
        const fields = new FormData(form);
        const data = {
          subject: fields.get("subject"),
          title: fields.get("title"),
          minutes: Number(fields.get("minutes")),
          published: fields.has("published"),
        };
        data.questions = questions.map(({ key }) => {
          const value = (name) => fields.get(key + "-" + name);
          return {
            prompt: value("prompt"),
            choices: letters.map(value),
            correct: Number(value("correct")),
            explanation: value("explanation"),
          };
        });
        if (exam) data.revision = exam.revision;
        await api(
          exam ? path + "/" + exam.id : path,
          exam ? "PUT" : "POST",
          data,
        );
      }
      location.replace("#exams");
    } catch (error) {
      onError(error);
      setBusy(false);
    }
  }
  return (
    <form id="editor" onSubmit={submit}>
      <div className="panel">
        <label>
          Subject
          <input
            name="subject"
            required
            maxLength={100}
            defaultValue={exam?.subject}
          />
        </label>
        <label>
          Exam title
          <input
            name="title"
            required
            maxLength={100}
            defaultValue={exam?.title}
          />
        </label>
        <label>
          Time limit in minutes
          <input
            type="number"
            min="1"
            max="240"
            required
            name="minutes"
            defaultValue={exam?.minutes ?? 10}
          />
        </label>
      </div>
      <div className="stack" id="questions">
        {questions.map(({ question: q, key }, i) => (
          <section key={key} className="question panel">
            <div className="row">
              <h3>Question {i + 1}</h3>
              <button
                type="button"
                disabled={questions.length === 1}
                onClick={() => {
                  if (confirm("Remove this question from the form?"))
                    setQuestions(questions.filter((item) => item.key !== key));
                }}
              >
                Remove
              </button>
            </div>
            <label>
              Question text
              <textarea
                name={key + "-prompt"}
                autoFocus={key >= (exam?.questions.length ?? 1)}
                maxLength={2000}
                required
                defaultValue={q.prompt}
              />
            </label>
            {letters.map((letter, index) => (
              <label key={letter}>
                Option {letter}
                <input
                  name={key + "-" + letter}
                  maxLength={2000}
                  required
                  defaultValue={q.choices?.[index]}
                />
              </label>
            ))}
            <label>
              Correct option
              <select
                name={key + "-correct"}
                required
                defaultValue={q.correct ?? ""}
              >
                <option value="">Select an answer</option>
                {letters.map((letter, index) => (
                  <option key={letter} value={index}>
                    {letter}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Explanation
              <textarea
                name={key + "-explanation"}
                maxLength={2000}
                required
                defaultValue={q.explanation}
              />
            </label>
          </section>
        ))}
      </div>
      <button
        className="secondary"
        type="button"
        id="add"
        disabled={questions.length >= 100}
        onClick={() =>
          setQuestions([...questions, { question: {}, key: nextKey.current++ }])
        }
      >
        Add question
      </button>
      <div className="row">
        <label className="inline">
          <input
            name="published"
            type="checkbox"
            defaultChecked={exam?.published}
          />
          Published to students
        </label>
        <button disabled={busy} className="primary">
          Save exam
        </button>
      </div>
      <div className="row">
        <a href="#exams">Cancel</a>
        {exam && (
          <button
            type="submit"
            formNoValidate
            disabled={busy}
            className="danger"
            id="delete"
          >
            Delete exam
          </button>
        )}
      </div>
    </form>
  );
}
