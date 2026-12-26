const apiURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
export const date = (seconds) =>
  new Date(seconds * 1000).toLocaleString("en-GB", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export const score = (item) => Math.round((item.correct * 100) / item.count);
export const mean = (rows) =>
  rows.length
    ? Math.round(rows.reduce((n, r) => n + score(r), 0) / rows.length) + "%"
    : "—";

export async function api(path, method = "GET", data) {
  const headers = {};
  if (sessionStorage.token)
    headers.Authorization = "Bearer " + sessionStorage.token;
  if (data) headers["Content-Type"] = "application/json";
  const response = await fetch(apiURL + path, {
    method,
    headers,
    body: JSON.stringify(data),
  }).catch(() => {
    throw Error(
      "Cannot reach the StudyHelp API. Check the connection and try again.",
    );
  });
  if (response.status === 401 && sessionStorage.token) {
    sessionStorage.removeItem("token");
    location.reload();
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = body?.detail;
    throw Error(
      Array.isArray(detail)
        ? detail[0].msg
        : detail || "Request failed. Please retry.",
    );
  }
  return body;
}
