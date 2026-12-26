import { useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import Button from "../AdminButton";
import Logo from "../../components/Logo";
import { useAuth } from "../AuthContext";
import { Alert, inputCls, labelCls, useAdminTitle } from "../ui";

export default function Login() {
  useAdminTitle("Sign in");
  const { status, login } = useAuth();
  const [params] = useSearchParams();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const next = params.get("next");
  const target = next && next.startsWith("/admin") && !next.startsWith("/admin/login") ? next : "/admin";

  if (status === "signed-in") return <Navigate to={target} replace />;

  async function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await login(String(form.get("email")), String(form.get("password")));
    } catch (err) {
      setError(err.message);
      e.target.elements.password.value = "";
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-brand-50 px-4 py-10">
      <div className="w-full max-w-[400px]">
        <div className="mb-6 flex items-center justify-center gap-3">
          <Logo />
          <span className="rounded-full bg-brand-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-brand-600">Admin</span>
        </div>
        <form onSubmit={submit} className="grid gap-4 rounded-[22px] border border-line bg-white p-6 shadow-soft sm:p-8">
          <h1 className="text-2xl font-extrabold">Sign in</h1>
          {status === "not-configured" && (
            <Alert type="error">The admin panel is not set up yet: ADMIN_EMAIL, ADMIN_PASSWORD_HASH and SESSION_SECRET are missing on the server.</Alert>
          )}
          <div>
            <label htmlFor="ad-email" className={labelCls}>Email</label>
            <input id="ad-email" name="email" type="email" autoComplete="username" required maxLength={254} className={inputCls} />
          </div>
          <div>
            <label htmlFor="ad-password" className={labelCls}>Password</label>
            <input id="ad-password" name="password" type="password" autoComplete="current-password" required maxLength={200} className={inputCls} />
          </div>
          <Alert type="error">{error}</Alert>
          <Button type="submit" disabled={busy || status === "checking"}>{busy ? "Signing in…" : "Sign in"}</Button>
        </form>
        <p className="mt-4 text-center text-sm"><a href="/">← Back to the website</a></p>
      </div>
    </div>
  );
}
