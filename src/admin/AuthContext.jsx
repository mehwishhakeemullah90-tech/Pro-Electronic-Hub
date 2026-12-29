import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { adminApi, onSessionEnded, setCsrfToken } from "./api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

// status: "checking" | "signed-in" | "signed-out" | "not-configured"
// problem: a readable sentence when the server is not set up or could not be checked, shown on the login page.
export function AuthProvider({ children }) {
  const [auth, setAuth] = useState({ status: "checking", email: null, problem: "" });

  const apply = useCallback((data) => {
    setCsrfToken(data?.authenticated ? data.csrfToken : null);
    if (data?.authenticated) setAuth({ status: "signed-in", email: data.email, problem: "" });
    else if (data?.configured === false) {
      setAuth({ status: "not-configured", email: null, problem: typeof data.message === "string" ? data.message : "Admin is not configured on the server." });
    } else setAuth({ status: "signed-out", email: null, problem: "" });
  }, []);

  useEffect(() => {
    onSessionEnded(() => apply(null));
    adminApi("/session").then(apply, (err) => {
      apply(null);
      setAuth((a) => ({ ...a, problem: err?.message ? String(err.message) : "Could not check whether you are signed in." }));
    });
  }, [apply]);

  const login = useCallback(async (email, password) => apply(await adminApi("/login", { method: "POST", body: { email, password } })), [apply]);
  const logout = useCallback(async () => {
    try {
      await adminApi("/logout", { method: "POST" });
    } finally {
      apply(null);
    }
  }, [apply]);

  return <AuthContext.Provider value={{ ...auth, login, logout }}>{children}</AuthContext.Provider>;
}
