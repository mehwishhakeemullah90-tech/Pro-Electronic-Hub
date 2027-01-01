import { NavLink, Outlet, useNavigate } from "react-router-dom";
import Logo from "../components/Logo";
import { useAuth } from "./AuthContext";
import { useConfirmLeave } from "./unsaved";

const NAV = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/products", label: "Products" },
  { to: "/admin/prices/import", label: "Import prices" },
  { to: "/admin/leads", label: "Leads" },
];

export default function AdminLayout() {
  const { email, logout } = useAuth();
  const confirmLeave = useConfirmLeave();
  const navigate = useNavigate();
  const guard = (e) => {
    if (!confirmLeave()) e.preventDefault();
  };

  async function signOut() {
    if (!confirmLeave()) return;
    await logout().catch(() => {});
    navigate("/admin/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-brand-50">
      <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur-md">
        <div className="wrap flex h-16 items-center gap-3">
          <div onClickCapture={guard}>
            {/* On phones: as large as fits beside the Log out button, never above 30px. */}
            <Logo size="h-[min(30px,calc((100vw_-_132px)/8.4))] sm:h-10" />
          </div>
          {/* Hidden on phones, where the wider logo needs the room; the admin menu below still shows it. */}
          <span className="hidden rounded-full bg-brand-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-brand-600 sm:inline">Admin</span>
          <nav aria-label="Admin" className="ml-4 hidden gap-1 xl:flex">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} onClick={guard}
                className={({ isActive }) => `whitespace-nowrap rounded-[10px] px-3 py-2 text-[14.5px] font-medium transition ${isActive ? "bg-brand-100 text-brand-600" : "text-ink hover:bg-brand-100 hover:text-brand-600"}`}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden max-w-[220px] truncate text-sm text-muted 2xl:inline" title={email}>{email}</span>
            <a href="/" target="_blank" rel="noopener noreferrer" className="hidden whitespace-nowrap text-sm font-semibold sm:inline">View site ↗</a>
            <button type="button" onClick={signOut}
              className="cursor-pointer whitespace-nowrap rounded-full border-[1.5px] border-brand-600 px-4 py-1.5 text-sm font-semibold text-brand-600 transition hover:bg-brand-600 hover:text-white">
              Log out
            </button>
          </div>
        </div>
        <nav aria-label="Admin" className="wrap flex flex-wrap gap-1 pb-2 xl:hidden">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} onClick={guard}
              className={({ isActive }) => `whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold ${isActive ? "bg-grad text-white" : "border border-line bg-white text-brand-900"}`}>
              {n.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main id="main" className="wrap py-6 sm:py-10">
        <Outlet />
      </main>
    </div>
  );
}
