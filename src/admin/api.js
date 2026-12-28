// All admin requests go through here: same-site cookie, JSON, and the CSRF token on every write.
let csrfToken = null;
let onSignedOut = () => {};
export const setCsrfToken = (token) => (csrfToken = token);
export const onSessionEnded = (fn) => (onSignedOut = fn);

export class ApiError extends Error {
  constructor(status, message) {
    super(typeof message === "string" ? message : "Something went wrong. Please try again.");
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
    const message = errorMessage(res, data);
    if (res.status === 401 && !path.startsWith("/login") && !isVercelReply(res, data)) onSignedOut();
    throw new ApiError(res.status, message);
  }
  return data;
}

// Text from a value that might be a string, an object with a message, or anything else.
const textOf = (v) => (typeof v === "string" ? v.trim() : v && typeof v.message === "string" ? v.message.trim() : "");

// Vercel itself answered (preview protection, or the function crashed), not our server.
// Its JSON looks like { error: { code, message } }, and a crash also sets the x-vercel-error header.
const isVercelReply = (res, data) => Boolean(res.headers.get("x-vercel-error") || data?.protection || (data?.error && typeof data.error === "object"));

// Always a readable sentence, never an object.
function errorMessage(res, data) {
  const vercelError = res.headers.get("x-vercel-error");
  if (data?.protection || (res.status === 401 && isVercelReply(res, data))) {
    return "This preview is protected by Vercel. Sign in to Vercel in this browser, then reload the page.";
  }
  if (vercelError) {
    return `The server could not start or crashed (Vercel error ${vercelError}). The Vercel function logs show why; often DATABASE_URL is missing for this environment.`;
  }
  // Our server sends { error: "text" }.
  const text = textOf(data?.error) || textOf(data?.message) || textOf(data);
  if (text) return text;
  return `Something went wrong (error ${res.status}). Please try again.`;
}
