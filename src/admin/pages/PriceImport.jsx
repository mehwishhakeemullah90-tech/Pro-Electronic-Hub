import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../AdminButton";
import { formatPrice } from "../../lib/catalog";
import { adminApi } from "../api";
import { useUnsavedChanges } from "../unsaved";
import { Alert, Card, PageTitle, formatDate, inputCls, labelCls, useAdminTitle } from "../ui";

const MAX_BYTES = 1024 * 1024;

// A spreadsheet must not run a cell as a formula: such cells get a leading apostrophe.
const cell = (v) => {
  const s = String(v ?? "");
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

async function downloadCurrentPrices() {
  const { products } = await adminApi("/products?sort=default");
  const lines = [["model", "ex_tax", "sales_tax", "mrp", "effective_from"].join(",")];
  for (const p of products) lines.push([p.model, p.ex_tax, p.sales_tax, p.mrp, p.effective_from].map(cell).join(","));
  const blob = new Blob([`${lines.join("\r\n")}\r\n`], { type: "text/csv;charset=utf-8" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `peh-prices-${new Date().toISOString().slice(0, 10)}.csv` });
  a.click();
  URL.revokeObjectURL(a.href);
}

function Rows({ title, rows, tone = "", render, empty }) {
  if (!rows.length) return empty ? <p className="text-sm text-muted">{empty}</p> : null;
  return (
    <details open={rows.length <= 20} className="rounded-xl border border-line">
      <summary className={`cursor-pointer px-4 py-3 text-sm font-bold ${tone}`}>{title} ({rows.length})</summary>
      <div className="overflow-x-auto border-t border-line">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <tbody>{rows.map(render)}</tbody>
        </table>
      </div>
    </details>
  );
}

export default function PriceImport() {
  useAdminTitle("Import prices");
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState("");
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  useUnsavedChanges(Boolean(preview && preview.summary.changed && !result));

  function pickFile(e) {
    const file = e.target.files?.[0];
    setError("");
    setPreview(null);
    setResult(null);
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setError("The file is larger than 1 MB.");
      return;
    }
    setFileName(file.name);
    file.text().then(setCsv);
  }

  async function runPreview() {
    setBusy("preview");
    setError("");
    setResult(null);
    try {
      setPreview(await adminApi("/prices/import", { method: "POST", body: { csv } }));
    } catch (e) {
      setPreview(null);
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  async function apply() {
    const n = preview.summary.changed;
    const skipped = preview.summary.unmatched + preview.summary.invalid;
    if (!window.confirm(`Change the price of ${n} product${n === 1 ? "" : "s"}?${skipped ? `\n${skipped} row(s) will be skipped.` : ""}`)) return;
    setBusy("apply");
    setError("");
    try {
      setResult(await adminApi("/prices/import", { method: "POST", body: { csv, confirm: true, fingerprint: preview.fingerprint, note: note.trim() } }));
    } catch (e) {
      setError(e.message);
      if (e.status === 409) setPreview(null);
    } finally {
      setBusy("");
    }
  }

  const s = preview?.summary;
  return (
    <>
      <PageTitle
        title="Import prices"
        subtitle="Update many prices at once from a CSV file. You see a preview first; nothing changes until you confirm."
        action={<Button variant="outline" size="sm" onClick={() => downloadCurrentPrices().catch((e) => setError(e.message))}>Download current prices (CSV)</Button>}
      />

      <Card className="mb-5">
        <p className="mb-4 text-sm text-muted">
          Columns: <code className="rounded bg-brand-50 px-1.5 py-0.5 text-brand-900">model, ex_tax, sales_tax, mrp, effective_from</code>. Whole numbers only; ex_tax + sales_tax must equal mrp;
          dates like <code className="rounded bg-brand-50 px-1.5 py-0.5 text-brand-900">2027-01-01</code> (leave empty to keep the current date). Products are never added or deleted here.
        </p>
        <div className="grid gap-4">
          <div>
            <label htmlFor="imp-file" className={labelCls}>CSV file</label>
            <input id="imp-file" type="file" accept=".csv,text/csv" onChange={pickFile}
              className="block w-full text-sm file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-brand-100 file:px-4 file:py-2 file:font-semibold file:text-brand-600" />
          </div>
          <div>
            <label htmlFor="imp-text" className={labelCls}>…or paste the rows here</label>
            <textarea id="imp-text" rows={6} value={csv} spellCheck={false}
              onChange={(e) => { setCsv(e.target.value); setFileName(""); setPreview(null); setResult(null); }}
              placeholder={"model,ex_tax,sales_tax,mrp,effective_from\nHR-66B,28390,5110,33500,2026-12-01"} className={`${inputCls} font-mono text-[13px]`} />
            {fileName && <p className="mt-1 text-[13px] text-muted">Loaded {fileName}</p>}
          </div>
          <div>
            <Button onClick={runPreview} disabled={!csv.trim() || busy !== ""}>{busy === "preview" ? "Checking…" : "Preview changes"}</Button>
          </div>
        </div>
      </Card>

      <Alert type="error" className="mb-5">{error}</Alert>
      {result && (
        <Alert type="success" className="mb-5">
          Done: {result.summary.changed} price{result.summary.changed === 1 ? "" : "s"} changed. They show on the public site within about a minute.{" "}
          <Link to="/admin">Back to the dashboard</Link>
        </Alert>
      )}

      {preview && !result && (
        <Card title="Preview">
          <ul className="mb-5 flex flex-wrap gap-2 text-sm">
            {[
              ["Rows", s.rows, "bg-brand-50 text-brand-900"],
              ["Matched", s.matched, "bg-brand-50 text-brand-900"],
              ["Will change", s.changed, "bg-[#ECFAF1] text-[#0B5B30]"],
              ["Already up to date", s.unchanged, "bg-brand-50 text-muted"],
              ["Not found", s.unmatched, "bg-[#FFF4E0] text-[#7A4A00]"],
              ["Invalid", s.invalid, "bg-[#FFF1F0] text-[#9B1C1C]"],
            ].map(([label, n, cls]) => (
              <li key={label} className={`rounded-full px-3.5 py-1.5 font-semibold ${cls}`}>{label}: {n}</li>
            ))}
          </ul>

          <div className="grid gap-3">
            <Rows title="Will change" tone="text-[#0B5B30]" rows={preview.changed} empty="No prices would change."
              render={(c) => (
                <tr key={c.row} className="border-b border-line last:border-0">
                  <td className="px-4 py-2.5 text-muted">Row {c.row}</td>
                  <td className="px-4 py-2.5 font-semibold"><Link to={`/admin/products/${c.product_id}`} target="_blank">{c.model}</Link></td>
                  <td className="whitespace-nowrap px-4 py-2.5">{formatPrice(c.old?.mrp) ?? "—"} → <strong className="text-brand-600">{formatPrice(c.new.mrp)}</strong></td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-muted">{formatPrice(c.new.ex_tax)} + {formatPrice(c.new.sales_tax)}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-muted">from {formatDate(c.new.effective_from)}</td>
                </tr>
              )} />
            <Rows title="Not found (skipped)" tone="text-[#7A4A00]" rows={preview.unmatched}
              render={(r) => (
                <tr key={r.row} className="border-b border-line last:border-0">
                  <td className="w-24 px-4 py-2.5 text-muted">Row {r.row}</td>
                  <td className="px-4 py-2.5">{r.model} — no product has this model</td>
                </tr>
              )} />
            <Rows title="Invalid (skipped)" tone="text-[#9B1C1C]" rows={preview.invalid}
              render={(r) => (
                <tr key={r.row} className="border-b border-line last:border-0">
                  <td className="w-24 px-4 py-2.5 text-muted">Row {r.row}</td>
                  <td className="px-4 py-2.5 font-semibold">{r.model || "(no model)"}</td>
                  <td className="px-4 py-2.5">{r.reason}</td>
                </tr>
              )} />
          </div>

          {s.changed > 0 && (
            <div className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-[1fr_auto] sm:items-end">
              <div>
                <label htmlFor="imp-note" className={labelCls}>Note for the price history (optional)</label>
                <input id="imp-note" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="CSV import" className={inputCls} />
              </div>
              <Button onClick={apply} disabled={busy !== ""}>{busy === "apply" ? "Applying…" : `Apply ${s.changed} change${s.changed === 1 ? "" : "s"}`}</Button>
            </div>
          )}
        </Card>
      )}
    </>
  );
}
