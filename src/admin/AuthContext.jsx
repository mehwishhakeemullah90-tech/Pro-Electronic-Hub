import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { adminApi, onSessionEnded, setCsrfToken } from "./api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

// status: "checking" | "signed-in" | "signed-out" | "not-configured"
export function AuthProvider({ children }) {
  const [auth, setAuth] = useState({ status: "checking", email: null });

  const apply = useCallback((data) => {
    setCsrfToken(data?.authenticated ? data.csrfToken : null);
    if (data?.authenticated) setAuth({ status: "signed-in", email: data.email });
    else setAuth({ status: data?.configured === false ? "not-configured" : "signed-out", email: null });
  }, []);

  useEffect(() => {
    onSessionEnded(() => apply(null));
    adminApi("/session").then(apply, () => apply(null));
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
