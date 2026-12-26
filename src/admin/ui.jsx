// Small building blocks for the admin pages, in the site's own colours and fonts.
import { useEffect } from "react";

export const inputCls =
  "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink outline-none transition placeholder:text-muted/70 focus:border-brand-400 focus:ring-4 focus:ring-brand-400/15 disabled:bg-brand-50 disabled:text-muted";
export const labelCls = "mb-1.5 block text-[13.5px] font-semibold text-brand-900";
export const smallBtn =
  "inline-flex cursor-pointer items-center justify-center rounded-lg border border-line bg-white px-2.5 py-1.5 text-[13px] font-semibold text-brand-900 transition hover:border-brand-400 hover:text-brand-600 disabled:cursor-not-allowed disabled:opacity-40";

export function useAdminTitle(title) {
  useEffect(() => {
    document.title = `${title} · Admin · Pro Electronic Hub`;
  }, [title]);
}

export function PageTitle({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[clamp(1.5rem,3vw,2rem)] font-extrabold">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ title, children, className = "", action }) {
  return (
    <section className={`rounded-[18px] border border-line bg-white p-4 shadow-soft sm:p-6 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-lg font-bold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const ALERTS = {
  success: "border-[#B7E4C7] bg-[#ECFAF1] text-[#0B5B30]",
  error: "border-[#F5C2C0] bg-[#FFF1F0] text-[#9B1C1C]",
  info: "border-line bg-brand-50 text-brand-900",
};
export function Alert({ type = "info", children, className = "" }) {
  if (!children) return null;
  return (
    <div role={type === "error" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-sm ${ALERTS[type]} ${className}`}>
      {children}
    </div>
  );
}

export function Loading({ label = "Loading…" }) {
  return (
    <div role="status" className="rounded-[18px] border border-line bg-white px-6 py-10 text-center text-muted">
      {label}
    </div>
  );
}

const dateTime = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });
const dateOnly = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const formatDateTime = (iso) => (iso ? dateTime.format(new Date(iso)) : "—");
export const formatDate = (ymd) => (ymd ? dateOnly.format(new Date(`${ymd}T00:00:00Z`)) : "—");
