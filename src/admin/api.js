// All admin requests go through here: same-site cookie, JSON, and the CSRF token on every write.
let csrfToken = null;
let onSignedOut = () => {};
export const setCsrfToken = (token) => (csrfToken = token);
export const onSessionEnded = (fn) => (onSignedOut = fn);

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function adminApi(path, { method = "GET", body } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (method !== "GET" && csrfToken) headers["X-CSRF-Token"] = csrfToken;
  let res;
  try {
    res = await fetch(`/api/admin${path}`, { method, headers, credentials: "same-origin", body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, "Could not reach the server. Check your internet connection and try again.");
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* not JSON */
  }
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith("/login")) onSignedOut();
    throw new ApiError(res.status, data?.error || `Something went wrong (error ${res.status}).`);
  }
  return data;
}
