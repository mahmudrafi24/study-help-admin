import { useState } from "react";
import { api } from "./api";

export const brand = (
  <div className="brand">
    <i />
    StudyHelp
  </div>
);
export async function logout() {
  try {
    await api("/logout", "POST");
  } catch {
  } finally {
    sessionStorage.removeItem("token");
    history.replaceState(null, "", location.pathname);
    location.reload();
  }
}
export function Credentials({ change = false, onError }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const fields = Object.fromEntries(new FormData(event.currentTarget));
      if (change) {
        await api("/password", "PUT", fields);
        sessionStorage.removeItem("token");
      } else {
        const result = await api("/login", "POST", fields);
        sessionStorage.token = result.token;
        history.replaceState(null, "", "#dashboard");
      }
      location.reload();
    } catch (err) {
      setBusy(false);
      if (change) setError(err.message);
      else onError(err);
    }
  }
  const form = (
    <form id={change ? "change" : "auth"} onSubmit={submit}>
      {change ? (
        <>
          <h2>Change password</h2>
          <label>
            Current password
            <input
              type="password"
              name="current"
              autoComplete="current-password"
              required
            />
          </label>
        </>
      ) : (
        <>
          <h1>Admin sign in</h1>
          <label>
            Email
            <input
              type="email"
              name="email"
              autoComplete="username"
              required
              maxLength={254}
              placeholder="Example@email.com"
            />
          </label>
        </>
      )}
      <label>
        {change ? "New password" : "Password"}
        <input
          type="password"
          name="password"
          required
          minLength={12}
          maxLength={128}
          autoComplete={change ? "new-password" : "current-password"}
          placeholder="At least 12 characters"
        />
      </label>
      {change && <p role="alert">{error}</p>}
      <button disabled={busy} className="primary">
        {change ? "Save and sign out" : "Sign in"}
      </button>
    </form>
  );
  return change ? (
    form
  ) : (
    <div className="auth">
      <section>
        {brand}
        {form}
      </section>
      <div className="art" />
    </div>
  );
}
