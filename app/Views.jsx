import { useState } from "react";
import { api, date, mean, score } from "./api";
import Editor from "./Editor";

export function Icon({ name }) {
  return <img alt="" src={"/assets/" + name + ".svg"} />;
}
export function Activity({ attempts }) {
  return (
    <section className="recent">
      <h2>Recent Activity</h2>
      {attempts.length ? (
        attempts.slice(0, 3).map((r, i) => (
          <div key={i}>
            <Icon name={["enter", "fingerprint", "person"][i]} />
            <span>
              {r.name} · {r.title}
              <small>
                {r.finished
                  ? score(r) + "% · " + date(r.finished)
                  : "Started " + date(r.started)}
              </small>
            </span>
          </div>
        ))
      ) : (
        <p>No activity yet.</p>
      )}
    </section>
  );
}
const create = (
  <a className="primary" href="#new">
    New exam
  </a>
);
function examRow(exam, i) {
  return (
    <a
      key={exam.id}
      className={"tile " + (["purple", "green"][i] || "")}
      href={"#edit/" + exam.id}
    >
      <span>
        <small>{exam.subject}</small>
        <b>{exam.title}</b>
        {exam.questions.length} questions · {exam.minutes} min
      </span>
      <span>
        {exam.published ? "Published" : "Draft"}
        <small>Edit exam</small>
      </span>
    </a>
  );
}
function Dashboard({ exams, students, attempts }) {
  const published = exams.filter((e) => e.published).length;
  const done = attempts.filter((a) => a.finished);
  const stats = [
    ["Total Exams", exams.length, published + " published"],
    ["Average Score", mean(done), done.length + " attempts"],
    [
      "Students",
      students.length,
      students.filter((s) => s.active).length + " active",
    ],
  ];
  const tasks = [
    ["new", "Create a practice exam", "Add questions and solutions"],
    ["exams", "Review the exam bank", exams.length - published + " drafts"],
    ["students", "Manage students", students.length + " registered"],
  ];
  return (
    <div className="columns">
      <div className="stack">
        <div className="stats">
          {stats.map(([title, value, sub]) => (
            <div key={title}>
              <h3>{title}</h3>
              <strong>{value}</strong>
              <span>{sub}</span>
            </div>
          ))}
        </div>
        <section className="panel">
          <div className="row">
            <h2>Exam Bank</h2>
            {create}
          </div>
          {exams.length ? (
            exams.slice(0, 4).map(examRow)
          ) : (
            <p>Create your first exam to get started.</p>
          )}
          <a href="#exams">View all exams</a>
        </section>
      </div>
      <div>
        <Activity attempts={attempts} />
        <section className="tasks">
          <h2>Tasks</h2>
          {tasks.map(([href, title, sub], i) => (
            <a key={href} href={"#" + href}>
              <Icon name={["priority", "warn", "go"][i]} />
              <span>
                {title}
                <small>{sub}</small>
              </span>
              <Icon name={["red", "orange", "right"][i]} />
            </a>
          ))}
        </section>
      </div>
    </div>
  );
}
function attemptRow(r, i) {
  return (
    <div className="tile" key={i}>
      <span>
        <small>
          {r.name} · {r.email}
        </small>
        <b>{r.title}</b>
        {date(r.finished || r.started)}
      </span>
      <span>
        {r.finished ? score(r) + "%" : "In progress"}
        <small>
          {r.finished
            ? r.correct + " / " + r.count + " correct"
            : r.answered + " answered"}
        </small>
      </span>
    </div>
  );
}
export function View({ page, id, data, changePassword, onError, refresh }) {
  const [search, setSearch] = useState("");
  const { user, exams, attempts } = data;
  if (page === "profile")
    return (
      <section className="panel">
        <h2>{user.name}</h2>
        <p>{user.email}</p>
        <p>
          Account type · {user.role === "admin" ? "Administrator" : "Student"}
        </p>
        <button className="primary" id="editPassword" onClick={changePassword}>
          Change password
        </button>
      </section>
    );
  if (page === "edit" || page === "new") {
    const exam =
      page === "edit" ? exams.find((e) => e.id === Number(id)) : undefined;
    if (page === "edit" && !exam)
      return <a href="#exams">Exam unavailable. Return to bank.</a>;
    return <Editor exam={exam} onError={onError} />;
  }
  function studentRow(student) {
    const completed = attempts.filter(
      (a) => a.email === student.email && a.finished,
    );
    const action = student.active ? "Suspend" : "Reactivate";
    async function toggle() {
      if (!confirm(action + " access for " + student.email + "?")) return;
      try {
        await api(
          "/admin/students/" + student.id + "?active=" + !student.active,
          "PUT",
        );
        refresh();
      } catch (error) {
        onError(error);
      }
    }
    return (
      <div className="tile" key={student.id}>
        <span>
          <b>{student.name}</b>
          <small>{student.email}</small>
          {completed.length} completed · Average {mean(completed)}
        </span>
        <button
          onClick={toggle}
          className={student.active ? "danger" : "secondary"}
        >
          {action}
        </button>
      </div>
    );
  }
  const lists = {
    exams: ["Search by subject or title", examRow],
    students: ["Search students", studentRow],
    attempts: ["Search by student or exam", attemptRow],
  };
  if (!Object.hasOwn(lists, page)) return <Dashboard {...data} />;
  const [placeholder, row] = lists[page];
  const term = search.trim().toLowerCase();
  const matches = data[page].filter((r) =>
    [r.title, r.subject, r.name, r.email]
      .join(" ")
      .toLowerCase()
      .includes(term),
  );
  return (
    <section className="panel">
      <div className="row">
        <input
          type="search"
          id="search"
          aria-label="Search"
          placeholder={placeholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {page === "exams" && create}
      </div>
      <div className="stack" id="list">
        {matches.length ? matches.map(row) : <p>No entries found.</p>}
      </div>
    </section>
  );
}
