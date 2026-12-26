import { apiURL } from "./config.js";

export const $ = (selector) => document.querySelector(selector);
export const app = $("#app");
export const dialog = $("#dialog");
export const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export const icon = (name) => `<img alt="" src="assets/${name}.svg">`;
export const brand = '<div class="brand"><i></i>StudyHelp</div>';
export const date = (seconds) =>
  new Date(seconds * 1000).toLocaleString("en-GB", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export const score = (item) => Math.round((item.correct * 100) / item.count);
export const mean = (rows) =>
  rows.length ? Math.round(rows.reduce((n, r) => n + score(r), 0) / rows.length) + "%" : "—";

let errorTimeout;
export function showError(error) {
  const box = $("#error");
  box.hidden = false;
  box.textContent = error.message;
  clearTimeout(errorTimeout);
  errorTimeout = setTimeout(() => (box.hidden = true), 6000);
}
window.addEventListener("unhandledrejection", (e) => {
  showError(e.reason);
  if (!app.children.length) {
    app.innerHTML =
      '<div class="panel"><h2>Could not load StudyHelp</h2><button class="primary">Try again</button></div>';
    app.querySelector("button").onclick = () => location.reload();
  }
});

export async function api(path, method = "GET", data) {
  const headers = {};
  if (sessionStorage.token) headers.Authorization = "Bearer " + sessionStorage.token;
  if (data) headers["Content-Type"] = "application/json";
  const response = await fetch(apiURL + path, { method, headers, body: JSON.stringify(data) }).catch(() => {
    throw Error("Cannot reach the StudyHelp API. Check the connection and try again.");
  });
  if (response.status === 401 && sessionStorage.token) {
    sessionStorage.removeItem("token");
    location.reload();
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = body?.detail;
    throw Error(Array.isArray(detail) ? detail[0].msg : detail || "Request failed. Please retry.");
  }
  return body;
}

export function popup(content) {
  dialog.innerHTML = `<button class="close" aria-label="Close">×</button>${content}`;
  dialog.querySelector(".close").onclick = () => dialog.close();
  dialog.showModal();
}

export function signIn(register = false, staff = false) {
  app.innerHTML = `<div class="auth ${register ? "signup" : ""}">
    <section>${brand}<form id="auth">
      <h1>${staff ? "Admin sign in" : register ? "Welcome to StudyHelp!" : "Welcome Back"}</h1>
      ${register ? '<label>Full name<input required maxlength="80" name="name" autocomplete="name" placeholder="Your full name"></label>' : ""}
      <label>Email<input type="email" name="email" autocomplete="username" required maxlength="254" placeholder="Example@email.com"></label>
      <label>Password<input type="password" name="password" required minlength="12" maxlength="128"
        autocomplete="${register ? "new" : "current"}-password" placeholder="At least 12 characters"></label>
      ${register ? '<label>Confirm password<input type="password" name="confirm" required autocomplete="new-password" placeholder="Repeat your password"></label>' : ""}
      <button class="primary">${register ? "Create an account" : "Sign in"}</button>
      ${
        staff
          ? ""
          : register
            ? '<p>Already have an account? <a href="#login">Login</a></p>'
            : '<p>Don’t have an account? <a href="#signup">Sign up</a></p>'
      }
    </form></section><div class="art"></div></div>`;
  $("#auth").onsubmit = async (event) => {
    event.preventDefault();
    const form = event.target;
    const { confirm, ...data } = Object.fromEntries(new FormData(form));
    if (register && data.password !== confirm) return showError(Error("Passwords do not match."));
    const button = form.querySelector("button");
    button.disabled = true;
    try {
      const result = await api(register ? "/register" : "/login", "POST", data);
      sessionStorage.token = result.token;
      history.replaceState(null, "", "#dashboard");
      location.reload();
    } finally {
      button.disabled = false;
    }
  };
}

export function shell(user, links, page, title, content, activity) {
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
  const day = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  app.innerHTML = `<aside>${brand}<nav>
    ${links
      .map(
        ([href, image, text]) => `<a href="#${href}" title="${text}" aria-label="${text}"
      ${href === page ? 'aria-current="page"' : ""}>${icon(image)}<span>${text}</span></a>`,
      )
      .join("")}
    </nav></aside>
    <div class="workspace">
      <header>
        <button id="menu" aria-label="Toggle navigation" aria-expanded="false">${icon("menu")}</button>
        <button id="bell" aria-label="Recent activity">${icon("bell")}</button>
        <button id="account" aria-label="Account menu" aria-expanded="false">
          <span class="avatar">${esc(initials)}</span><span>${esc(user.name)}<small>${user.role === "admin" ? "Administrator" : "Student"}</small></span>${icon("down")}
        </button>
        <div id="dropdown" hidden>
          <a href="#profile">${icon("account")}Profile</a>
          <button id="password">${icon("lock")}Change password</button>
          <button id="logout">${icon("logout")}Log out</button>
        </div>
      </header>
      <div class="heading"><h1>${esc(title)}</h1><time>${day}</time></div>
      ${content}
    </div>`;
  document.title = title + " • StudyHelp";
  window.scrollTo(0, 0);
  $("#bell").onclick = () => popup(activity);
  $("#menu").onclick = () => $("#menu").setAttribute("aria-expanded", $("aside").classList.toggle("open"));
  $("#account").onclick = () => {
    $("#dropdown").hidden = !$("#dropdown").hidden;
    $("#account").setAttribute("aria-expanded", !$("#dropdown").hidden);
  };
  document.onclick = (e) => {
    if ($("#dropdown") && !e.target.closest("#account")) {
      $("#dropdown").hidden = true;
      $("#account").setAttribute("aria-expanded", "false");
    }
    if ($("aside") && !e.target.closest("#menu")) {
      $("aside").classList.remove("open");
      $("#menu").setAttribute("aria-expanded", "false");
    }
  };
  document.onkeydown = (e) => {
    if (e.key === "Escape") document.body.click();
  };
  $("#logout").onclick = async () => {
    try {
      await api("/logout", "POST");
    } finally {
      sessionStorage.removeItem("token");
      history.replaceState(null, "", location.pathname);
      location.reload();
    }
  };
  $("#password").onclick = () => {
    popup(`<form id="change"><h2>Change password</h2>
      <label>Current password<input type="password" name="current" autocomplete="current-password" required></label>
      <label>New password<input type="password" name="password" minlength="12" maxlength="128" placeholder="At least 12 characters" autocomplete="new-password" required></label>
      <p role="alert"></p><button class="primary">Save and sign out</button></form>`);
    $("#change").onsubmit = async (e) => {
      e.preventDefault();
      try {
        await api("/password", "PUT", Object.fromEntries(new FormData(e.target)));
        sessionStorage.removeItem("token");
        location.reload();
      } catch (error) {
        $("#change p").textContent = error.message;
      }
    };
  };
}

export function profile(user) {
  return `<section class="panel"><h2>${esc(user.name)}</h2><p>${esc(user.email)}</p>
    <p>Account type · ${user.role === "admin" ? "Administrator" : "Student"}</p>
    <button class="primary" id="editPassword">Change password</button></section>`;
}

export function stats(items) {
  return `<div class="stats">${items
    .map(([title, value, sub]) => `<div><h3>${title}</h3><strong>${value}</strong><span>${sub}</span></div>`)
    .join("")}</div>`;
}

export function recent(items) {
  return `<section class="recent"><h2>Recent Activity</h2>${
    items.length
      ? items
          .slice(0, 3)
          .map(
            ([label, detail], i) =>
              `<div>${icon(["enter", "fingerprint", "person"][i])}<span>${esc(label)}<small>${esc(detail)}</small></span></div>`,
          )
          .join("")
      : "<p>No activity yet.</p>"
  }</section>`;
}

export function tasks(items) {
  return `<section class="tasks"><h2>Tasks</h2>${items
    .map(
      ([href, title, sub], i) =>
        `<a href="#${href}">${icon(["priority", "warn", "go"][i])}<span>${esc(title)}<small>${esc(sub)}</small></span>${icon(["red", "orange", "right"][i])}</a>`,
    )
    .join("")}</section>`;
}
