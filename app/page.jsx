"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "./api";
import { Activity, Icon, View } from "./Views";
import { brand, Credentials, logout } from "./Account";

const links = [
  ["dashboard", "dashboard", "Dashboard"],
  ["profile", "profile", "Profile"],
  ["exams", "register", "Exam bank"],
  ["attempts", "schedule", "Attempts"],
  ["students", "results", "Students"],
];

function Workspace({ route, data, onError, refresh }) {
  const [menu, setMenu] = useState(null);
  const [popup, setPopup] = useState(null);
  const dialog = useRef(null);
  const [page, id] = route.split("/");
  const title =
    links.find(([key]) => key === page)?.[2] ??
    (page === "new" ? "New exam" : page === "edit" ? "Edit exam" : "Dashboard");
  useEffect(() => {
    document.title = title + " • StudyHelp";
    window.scrollTo(0, 0);
    function dismiss(event) {
      if (!event.target.closest("#account,#menu")) setMenu(null);
    }
    function escape(event) {
      if (event.key === "Escape") setMenu(null);
    }
    document.addEventListener("click", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("click", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [title]);
  function open(content) {
    setPopup(content);
    dialog.current.showModal();
  }
  const changePassword = () => open("password");
  const { user } = data;
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
  return (
    <>
      <aside className={menu === "nav" ? "open" : ""}>
        {brand}
        <nav>
          {links.map(([href, image, text]) => (
            <a
              key={href}
              href={"#" + href}
              title={text}
              aria-label={text}
              aria-current={page === href ? "page" : undefined}
            >
              <Icon name={image} />
              <span>{text}</span>
            </a>
          ))}
        </nav>
      </aside>
      <div className="workspace">
        <header>
          <button
            id="menu"
            aria-label="Toggle navigation"
            aria-expanded={menu === "nav"}
            onClick={() => setMenu(menu === "nav" ? null : "nav")}
          >
            <Icon name="menu" />
          </button>
          <button
            id="bell"
            aria-label="Recent activity"
            onClick={() => open("activity")}
          >
            <Icon name="bell" />
          </button>
          <button
            id="account"
            aria-label="Account menu"
            aria-expanded={menu === "account"}
            onClick={() => setMenu(menu === "account" ? null : "account")}
          >
            <span className="avatar">{initials}</span>
            <span>
              {user.name}
              <small>
                {user.role === "admin" ? "Administrator" : "Student"}
              </small>
            </span>
            <Icon name="down" />
          </button>
          <div id="dropdown" hidden={menu !== "account"}>
            <a href="#profile">
              <Icon name="account" />
              Profile
            </a>
            <button id="password" onClick={changePassword}>
              <Icon name="lock" />
              Change password
            </button>
            <button id="logout" onClick={logout}>
              <Icon name="logout" />
              Log out
            </button>
          </div>
        </header>
        <div className="heading">
          <h1>{title}</h1>
          <time>
            {new Date().toLocaleDateString("en-US", { dateStyle: "full" })}
          </time>
        </div>
        <View {...{ page, id, data, changePassword, onError, refresh }} />
      </div>
      <dialog ref={dialog} onClose={() => setPopup(null)}>
        <button
          className="close"
          aria-label="Close"
          onClick={() => dialog.current.close()}
        >
          ×
        </button>
        {popup === "password" ? (
          <Credentials change />
        ) : (
          popup === "activity" && <Activity attempts={data.attempts} />
        )}
      </dialog>
    </>
  );
}

export default function Page() {
  const [state, setState] = useState(null);
  const [error, setError] = useState(null);
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision((n) => n + 1);
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), 6000);
    return () => clearTimeout(timer);
  }, [error]);
  useEffect(() => {
    if (!sessionStorage.token) {
      setState({ login: true });
      return;
    }
    let version = 0;
    async function load() {
      const current = ++version;
      const route = location.hash.slice(1) || "dashboard";
      try {
        const user = await api("/me");
        const [exams, students, attempts] = await Promise.all(
          ["exams", "students", "attempts"].map((key) => api("/admin/" + key)),
        );
        if (current === version)
          setState({ route, data: { user, exams, students, attempts } });
      } catch (err) {
        if (current === version) {
          setError(err);
          setState({ failed: true });
        }
      }
    }
    load();
    window.addEventListener("hashchange", load);
    return () => {
      version++;
      window.removeEventListener("hashchange", load);
    };
  }, [revision]);
  let content = "Loading…";
  if (state?.login) content = <Credentials onError={setError} />;
  if (state?.failed)
    content = (
      <div className="panel">
        <h2>Could not load StudyHelp</h2>
        <button className="primary" onClick={refresh}>
          Try again
        </button>
      </div>
    );
  if (state?.data)
    content = (
      <Workspace
        key={state.route}
        {...state}
        onError={setError}
        refresh={refresh}
      />
    );
  return (
    <>
      <main id="app">{content}</main>
      <div id="error" role="alert" hidden={!error}>
        {error?.message}
      </div>
    </>
  );
}
