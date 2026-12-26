import { $, api, esc, signIn, shell, profile, stats, recent, tasks, mean, date, score } from "./ui.js";

const links = [
  ["dashboard", "dashboard", "Dashboard"],
  ["profile", "profile", "Profile"],
  ["exams", "register", "Exam bank"],
  ["attempts", "schedule", "Attempts"],
  ["students", "results", "Students"],
];
let user,
  version = 0;

function examRow(exam, i) {
  return `<a class="tile ${["purple", "green"][i] || ""}" href="#edit/${exam.id}">
    <span><small>${esc(exam.subject)}</small><b>${esc(exam.title)}</b>
    ${exam.questions.length} questions · ${exam.minutes} min</span>
    <span>${exam.published ? "Published" : "Draft"}<small>Edit exam</small></span></a>`;
}

function editor(exam) {
  const form = $("#editor");
  form.innerHTML = `<div class="panel">
    <label>Subject<input name="subject" required maxlength="100" value="${esc(exam?.subject ?? "")}"></label>
    <label>Exam title<input name="title" required maxlength="100" value="${esc(exam?.title ?? "")}"></label>
    <label>Time limit in minutes<input type="number" min="1" max="240" required name="minutes" value="${exam?.minutes ?? 10}"></label>
    </div><div class="stack" id="questions"></div>
    <button class="secondary" type="button" id="add">Add question</button>
    <div class="row"><label class="inline"><input name="published" type="checkbox" ${exam?.published ? "checked" : ""}>Published to students</label>
    <button class="primary">Save exam</button></div>
    <div class="row"><a href="#exams">Cancel</a>
    ${exam ? '<button type="button" class="danger" id="delete">Delete exam</button>' : ""}</div>`;
  function refreshNumbers() {
    const questions = form.querySelectorAll(".question");
    questions.forEach((box, i) => {
      box.querySelector("h3").textContent = "Question " + (i + 1);
      box.querySelector("button").disabled = questions.length === 1;
    });
    $("#add").disabled = questions.length >= 100;
  }
  function add(q) {
    const box = document.createElement("section");
    box.className = "question panel";
    box.innerHTML = `<div class="row"><h3></h3><button type="button">Remove</button></div>
      <label>Question text<textarea maxlength="2000" required>${esc(q?.prompt ?? "")}</textarea></label>
      ${["A", "B", "C", "D"]
        .map(
          (letter, i) =>
            `<label>Option ${letter}<input maxlength="2000" required value="${esc(q?.choices[i] ?? "")}"></label>`,
        )
        .join("")}
      <label>Correct option<select required><option value="">Select an answer</option>
      ${["A", "B", "C", "D"].map((letter, i) => `<option value="${i}" ${q?.correct === i ? "selected" : ""}>${letter}</option>`).join("")}</select></label>
      <label>Explanation<textarea maxlength="2000" required>${esc(q?.explanation ?? "")}</textarea></label>`;
    box.querySelector("button").onclick = () => {
      if (confirm("Remove this question from the form?")) {
        box.remove();
        refreshNumbers();
      }
    };
    $("#questions").append(box);
    refreshNumbers();
    return box;
  }
  (exam?.questions || [null]).forEach(add);
  $("#add").onclick = () => add().querySelector("textarea").focus();
  if (exam)
    $("#delete").onclick = async () => {
      if (!confirm("Delete this exam from the bank? Existing attempts and results will be preserved."))
        return;
      await api("/admin/exams/" + exam.id + "?revision=" + exam.revision, "DELETE");
      location.replace("#exams");
    };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    data.minutes = Number(data.minutes);
    data.published = form.elements.published.checked;
    data.questions = [...form.querySelectorAll(".question")].map((box) => ({
      prompt: box.querySelector("textarea").value,
      choices: [...box.querySelectorAll("input")].map((input) => input.value),
      correct: Number(box.querySelector("select").value),
      explanation: box.querySelectorAll("textarea")[1].value,
    }));
    if (exam) data.revision = exam.revision;
    const button = form.querySelector(".primary");
    button.disabled = true;
    try {
      await api(exam ? "/admin/exams/" + exam.id : "/admin/exams", exam ? "PUT" : "POST", data);
      location.replace("#exams");
    } finally {
      button.disabled = false;
    }
  };
}

function searchable(rows, display, placeholder) {
  const search = $("#search");
  search.placeholder = placeholder;
  search.oninput = () => {
    const term = search.value.toLowerCase().trim();
    const matches = rows.filter((r) =>
      [r.title, r.subject, r.name, r.email].join(" ").toLowerCase().includes(term),
    );
    $("#list").innerHTML = matches.map(display).join("") || "<p>No entries found.</p>";
  };
  search.oninput();
}

async function render() {
  if (!sessionStorage.token) return signIn(false, true);
  const current = ++version;
  const [page, id] = location.hash.slice(1).split("/");
  user ??= await api("/me");
  const [exams, students, attempts] = await Promise.all(
    ["exams", "students", "attempts"].map((key) => api("/admin/" + key)),
  );
  if (current !== version) return;
  const activity = recent(
    attempts.map((r) => [
      r.name + " · " + r.title,
      r.finished ? score(r) + "% · " + date(r.finished) : "Started " + date(r.started),
    ]),
  );
  const title = links.find((l) => l[0] === page)?.[2] || "Dashboard";
  const show = (content, heading = title) =>
    shell(user, links, page || "dashboard", heading, content, activity);
  const create = '<a class="primary" href="#new">New exam</a>';
  const list = `<section class="panel"><div class="row"><input type="search" id="search" aria-label="Search">
    ${page === "exams" ? create : ""}</div><div class="stack" id="list"></div></section>`;
  if (page === "profile") {
    show(profile(user));
    $("#editPassword").onclick = () => $("#password").click();
  } else if (page === "edit" || page === "new") {
    const exam = exams.find((e) => e.id === Number(id));
    if (page === "edit" && !exam) return show('<a href="#exams">Exam unavailable. Return to bank.</a>');
    show('<form id="editor"></form>', exam ? "Edit exam" : "New exam");
    editor(exam);
  } else if (page === "exams") {
    show(list);
    searchable(exams, examRow, "Search by subject or title");
  } else if (page === "students") {
    show(list);
    searchable(
      students,
      (student) => {
        const completed = attempts.filter((a) => a.email === student.email && a.finished);
        return `<div class="tile"><span><b>${esc(student.name)}</b><small>${esc(student.email)}</small>
        ${completed.length} completed · Average ${mean(completed)}</span>
        <button data-id="${student.id}" class="${student.active ? "danger" : "secondary"}">${student.active ? "Suspend" : "Reactivate"}</button></div>`;
      },
      "Search students",
    );
    $("#list").onclick = async (e) => {
      const student = students.find((s) => s.id === Number(e.target.dataset.id));
      if (!student || !confirm(e.target.textContent + " access for " + student.email + "?")) return;
      await api("/admin/students/" + student.id + "?active=" + !student.active, "PUT");
      render();
    };
  } else if (page === "attempts") {
    show(list);
    searchable(
      attempts,
      (r) => `<div class="tile"><span><small>${esc(r.name)} · ${esc(r.email)}</small>
      <b>${esc(r.title)}</b>${date(r.finished || r.started)}</span>
      <span>${r.finished ? score(r) + "%" : "In progress"}
      <small>${r.finished ? r.correct + " / " + r.count + " correct" : r.answered + " answered"}</small></span></div>`,
      "Search by student or exam",
    );
  } else {
    const published = exams.filter((e) => e.published).length;
    const done = attempts.filter((a) => a.finished);
    const todo = [
      ["new", "Create a practice exam", "Add questions and solutions"],
      ["exams", "Review the exam bank", exams.length - published + " drafts"],
      ["students", "Manage students", students.length + " registered"],
    ];
    show(`<div class="columns"><div class="stack">
      ${stats([
        ["Total Exams", exams.length, published + " published"],
        ["Average Score", mean(done), done.length + " attempts"],
        ["Students", students.length, students.filter((s) => s.active).length + " active"],
      ])}
      <section class="panel"><div class="row"><h2>Exam Bank</h2>${create}</div>
        ${exams.slice(0, 4).map(examRow).join("") || "<p>Create your first exam to get started.</p>"}
        <a href="#exams">View all exams</a></section></div><div>${activity}${tasks(todo)}</div></div>`);
  }
}
window.onhashchange = render;
render();
