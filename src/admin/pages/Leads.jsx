import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CloseIcon, SearchIcon, WhatsAppIcon } from "../../components/Icons";
import AdminButton from "../AdminButton";
import { adminApi } from "../api";
import { Alert, Loading, PageTitle, formatDateTime, inputCls, labelCls, smallBtn, useAdminTitle } from "../ui";

const STATUSES = [
  ["new", "New"],
  ["contacted", "Contacted"],
  ["closed", "Closed"],
];
const STATUS_LABEL = Object.fromEntries(STATUSES);
const STATUS_STYLE = {
  new: "border-brand-400 bg-brand-100 text-brand-600",
  contacted: "border-[#F1D29B] bg-[#FFF4E0] text-[#7A4A00]",
  closed: "border-line bg-brand-50 text-muted",
};
const SOURCE_LABEL = {
  header: "Header button",
  menu: "Mobile menu",
  floating: "Floating button",
  product_page: "Product page",
  contact_form: "Contact form",
  contact_page: "Contact page",
  help_band: "Help band",
  footer: "Footer",
  other: "Other",
};
const EMPTY = { q: "", status: "", offers: "", from: "", to: "" };

// +923001234567 -> "+92 300 1234567" for reading, and the digits for wa.me.
const showPhone = (p) => `${p.slice(0, 3)} ${p.slice(3, 6)} ${p.slice(6)}`;
const waLink = (p) => `https://wa.me/${p.replace(/\D/g, "")}`;

function PhoneActions({ phone, name }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <a href={waLink(phone)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${name}`}
        className="inline-flex items-center gap-1 rounded-lg bg-[#0F7A3E] px-2.5 py-1.5 text-[13px] font-semibold text-white transition hover:bg-[#0B6331] hover:text-white">
        <WhatsAppIcon className="size-3.5" /> WhatsApp
      </a>
      <a href={`tel:${phone}`} aria-label={`Call ${name}`} className={smallBtn}>Call</a>
    </span>
  );
}

function StatusSelect({ lead, onChange, disabled }) {
  return (
    <label>
      <span className="sr-only">Status for {lead.name}</span>
      <select value={lead.status} disabled={disabled} onChange={(e) => onChange(lead, { status: e.target.value })}
        className={`cursor-pointer rounded-lg border px-2 py-1.5 text-[13px] font-semibold outline-none focus:ring-4 focus:ring-brand-400/15 disabled:opacity-50 ${STATUS_STYLE[lead.status]}`}>
        {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

// Details, private note and delete, in a dialog (works the same on phones and desktop).
function LeadDialog({ lead, onClose, onSave, onDelete }) {
  const ref = useRef(null);
  const [note, setNote] = useState(lead?.admin_note ?? "");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  // Reset only when a different lead is opened (not when this one is updated after a save).
  const id = lead?.id;
  useEffect(() => {
    if (!lead) return;
    setNote(lead.admin_note);
    setError("");
    setSaved(false);
    if (!ref.current.open) ref.current.showModal();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!lead) return <dialog ref={ref} className="hidden" />;

  async function run(kind, fn) {
    setBusy(kind);
    setError("");
    setSaved(false);
    try {
      await fn();
      if (kind === "note") setSaved(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  const rows = [
    ["Received", formatDateTime(lead.created_at)],
    ["WhatsApp number", showPhone(lead.phone)],
    ["Email", lead.email || "—"],
    ["Offers", lead.wants_offers ? "Yes, wants offers" : "No"],
    ["Product", lead.product_model || "—"],
    ["Topic", lead.topic || "—"],
    ["Opened from", SOURCE_LABEL[lead.source] ?? lead.source],
    ["Page", lead.page_url || "—"],
    ["Last changed", formatDateTime(lead.updated_at)],
  ];
  return (
    <dialog ref={ref} aria-labelledby="lead-title" onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-[520px] overflow-y-auto rounded-[22px] bg-white p-0 text-ink shadow-float backdrop:bg-brand-900/60">
      <div className="p-5 sm:p-7">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="lead-title" className="break-words text-xl font-bold">{lead.name}</h2>
            <p className="mt-1 text-sm text-muted">Lead #{lead.id}</p>
          </div>
          <button type="button" onClick={() => ref.current.close()} aria-label="Close" className="-mr-2 -mt-2 grid size-10 flex-none cursor-pointer place-items-center rounded-full text-muted hover:bg-brand-100">
            <CloseIcon />
          </button>
        </div>
        <PhoneActions phone={lead.phone} name={lead.name} />
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          {rows.map(([k, val]) => (
            <div key={k} className="contents">
              <dt className="font-semibold text-brand-900">{k}</dt>
              <dd className="min-w-0 break-words text-ink">{val}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold text-brand-900">Status</span>
          <StatusSelect lead={lead} disabled={Boolean(busy)} onChange={(l, change) => run("status", () => onSave(l, change))} />
        </div>
        <div className="mt-5">
          <label htmlFor="lead-note" className={labelCls}>Private note (only admins see this)</label>
          <textarea id="lead-note" rows={3} maxLength={2000} value={note} onChange={(e) => { setNote(e.target.value); setSaved(false); }} className={inputCls} />
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <AdminButton size="sm" disabled={Boolean(busy) || note.trim() === lead.admin_note} onClick={() => run("note", () => onSave(lead, { admin_note: note }))}>
              {busy === "note" ? "Saving…" : "Save note"}
            </AdminButton>
            {saved && <span role="status" className="text-sm font-semibold text-[#0B5B30]">Note saved.</span>}
          </div>
        </div>
        <Alert type="error" className="mt-4">{error}</Alert>
        <div className="mt-6 border-t border-line pt-4">
          <button type="button" disabled={Boolean(busy)}
            onClick={() => window.confirm(`Delete the lead from ${lead.name}? This cannot be undone.`) && run("delete", () => onDelete(lead))}
            className="cursor-pointer rounded-lg border border-[#F5C2C0] bg-white px-3 py-2 text-sm font-semibold text-[#9B1C1C] transition hover:bg-[#FFF1F0] disabled:opacity-50">
            {busy === "delete" ? "Deleting…" : "Delete lead"}
          </button>
          <p className="mt-2 text-[12.5px] text-muted">Use this when a customer asks to be removed.</p>
        </div>
      </div>
    </dialog>
  );
}

export default function Leads() {
  useAdminTitle("Leads");
  const [params] = useSearchParams();
  // Only the status filter may come from the address (the dashboard links to ?status=new).
  // Search words stay in the page, never in the address, so names and numbers don't reach logs.
  const [filters, setFilters] = useState(() => ({ ...EMPTY, status: STATUS_LABEL[params.get("status")] ? params.get("status") : "" }));
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [exporting, setExporting] = useState(false);

  const set = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  // Search as you type, a moment after typing stops.
  useEffect(() => {
    const t = setTimeout(() => search.trim() !== filters.q && set("q", search.trim()), 300);
    return () => clearTimeout(t);
  }, [search, filters.q]);

  const load = useCallback(() => {
    let active = true;
    adminApi("/leads/search", { method: "POST", body: { ...filters, page } }).then(
      (d) => active && (setData(d), setError("")),
      (e) => active && setError(e.message),
    );
    return () => {
      active = false;
    };
  }, [filters, page]);
  useEffect(load, [load]);

  async function save(lead, change) {
    setBusyId(lead.id);
    try {
      const updated = await adminApi(`/leads/${lead.id}`, { method: "PATCH", body: change });
      setData((d) => ({ ...d, leads: d.leads.map((l) => (l.id === updated.id ? updated : l)) }));
      setError("");
    } finally {
      setBusyId(null);
    }
  }
  const saveInline = (lead, change) => save(lead, change).catch((e) => setError(e.message));

  async function remove(lead) {
    await adminApi(`/leads/${lead.id}`, { method: "DELETE" });
    setOpenId(null);
    load();
  }

  async function exportCsv() {
    setExporting(true);
    try {
      const { csv, filename } = await adminApi("/leads/export", { method: "POST", body: filters });
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: filename });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e.message);
    } finally {
      setExporting(false);
    }
  }

  const filtered = Object.values(filters).some(Boolean);
  const leads = data?.leads ?? [];
  const open = leads.find((l) => l.id === openId) ?? null;

  return (
    <>
      <PageTitle
        title="Leads"
        subtitle={data ? `${data.total} ${data.total === 1 ? "lead" : "leads"}${filtered ? (data.total === 1 ? " matches the filters" : " match the filters") : ""} · newest first · times in Pakistan time` : " "}
        action={<AdminButton variant="outline" size="sm" disabled={exporting || !data?.total} onClick={exportCsv}>{exporting ? "Exporting…" : "Export CSV"}</AdminButton>}
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]">
        <label className="relative sm:col-span-2 lg:col-span-1">
          <span className="sr-only">Search leads</span>
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, phone or product…" className={`${inputCls} pl-10`} />
        </label>
        <label>
          <span className="sr-only">Status</span>
          <select value={filters.status} onChange={(e) => set("status", e.target.value)} className={inputCls}>
            <option value="">All statuses</option>
            {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label>
          <span className="sr-only">Offers</span>
          <select value={filters.offers} onChange={(e) => set("offers", e.target.value)} className={inputCls}>
            <option value="">Offers: all</option>
            <option value="yes">Wants offers</option>
            <option value="no">No offers</option>
          </select>
        </label>
        <label className="flex items-center gap-2">
          <span className="w-10 flex-none text-[13px] font-semibold text-brand-900 lg:sr-only">From</span>
          <input type="date" aria-label="From date" value={filters.from} max={filters.to || undefined} onChange={(e) => set("from", e.target.value)} className={inputCls} />
        </label>
        <label className="flex items-center gap-2">
          <span className="w-10 flex-none text-[13px] font-semibold text-brand-900 lg:sr-only">To</span>
          <input type="date" aria-label="To date" value={filters.to} min={filters.from || undefined} onChange={(e) => set("to", e.target.value)} className={inputCls} />
        </label>
      </div>
      {filtered && (
        <button type="button" onClick={() => { setSearch(""); setFilters(EMPTY); setPage(1); }} className="mb-4 cursor-pointer text-sm font-semibold text-brand-600 underline">
          Clear filters
        </button>
      )}

      <Alert type="error" className="mb-4">{error}</Alert>
      {!data ? (
        <Loading />
      ) : leads.length === 0 ? (
        <div className="rounded-[18px] border border-dashed border-[#BCD6F7] bg-white px-6 py-9 text-center text-muted">
          {filtered ? "No leads match these filters." : "No leads yet. Customers who fill in the WhatsApp or contact form will appear here."}
        </div>
      ) : (
        <>
          {/* Phones, tablets and small laptops: one card per lead */}
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:hidden">
            {leads.map((l) => (
              <li key={l.id} className="rounded-[14px] border border-line bg-white p-4 shadow-soft">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="block break-words font-bold text-brand-900">{l.name}</span>
                    <span className="block text-[13px] text-muted">{formatDateTime(l.created_at)}</span>
                  </div>
                  <StatusSelect lead={l} disabled={busyId === l.id} onChange={saveInline} />
                </div>
                <p className="mt-2 text-sm font-semibold">{showPhone(l.phone)}</p>
                <div className="mt-2"><PhoneActions phone={l.phone} name={l.name} /></div>
                <p className="mt-2 text-[13px] text-muted">
                  {[l.product_model, l.wants_offers ? "Wants offers" : "No offers", SOURCE_LABEL[l.source] ?? l.source].filter(Boolean).join(" · ")}
                </p>
                <button type="button" onClick={() => setOpenId(l.id)} className={`${smallBtn} mt-3`}>Details &amp; note</button>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto rounded-[18px] border border-line bg-white shadow-soft xl:block">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-line bg-brand-50 text-left text-[13px] text-brand-900">
                  <th scope="col" className="px-4 py-3 font-semibold">Date &amp; time</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Name</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Phone</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Product</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Offers</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Source</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Details</span></th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => (
                  <tr key={l.id} className="border-b border-line align-top last:border-0 hover:bg-brand-50/60">
                    <td className="whitespace-nowrap px-4 py-3 text-muted">{formatDateTime(l.created_at)}</td>
                    <td className="max-w-[200px] break-words px-4 py-3 font-bold text-brand-900">
                      {l.name}
                      {l.admin_note && <span className="mt-0.5 block truncate text-xs font-normal text-muted" title={l.admin_note}>Note: {l.admin_note}</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="mb-1.5 block whitespace-nowrap font-semibold">{showPhone(l.phone)}</span>
                      <PhoneActions phone={l.phone} name={l.name} />
                    </td>
                    <td className="px-4 py-3">{l.product_model || <span className="text-muted">—</span>}</td>
                    <td className="px-4 py-3">{l.wants_offers ? <span className="font-semibold text-[#0B5B30]">Yes</span> : <span className="text-muted">No</span>}</td>
                    <td className="whitespace-nowrap px-4 py-3">{SOURCE_LABEL[l.source] ?? l.source}</td>
                    <td className="px-4 py-3"><StatusSelect lead={l} disabled={busyId === l.id} onChange={saveInline} /></td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => setOpenId(l.id)} className={smallBtn} aria-label={`Details and note for ${l.name}`}>Details</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.pages > 1 && (
            <nav aria-label="Pages" className="mt-4 flex items-center justify-center gap-3">
              <button type="button" className={smallBtn} disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>← Previous</button>
              <span className="text-sm text-muted">Page {data.page} of {data.pages}</span>
              <button type="button" className={smallBtn} disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Next →</button>
            </nav>
          )}
        </>
      )}

      <LeadDialog lead={open} onClose={() => setOpenId(null)} onSave={save} onDelete={remove} />
    </>
  );
}
