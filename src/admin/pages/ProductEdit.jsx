import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Button from "../AdminButton";
import { formatPrice } from "../../lib/catalog";
import { adminApi } from "../api";
import { useUnsavedChanges } from "../unsaved";
import { Alert, Card, Loading, PageTitle, formatDate, formatDateTime, inputCls, labelCls, smallBtn, useAdminTitle } from "../ui";

let nextKey = 0;
const withKeys = (specs) => specs.map(([label, value]) => ({ key: ++nextKey, label, value }));
const stripSlash = (u) => (u || "").replace(/^\//, "");

function detailsFrom(p) {
  return { name: p.name, series: p.series, review_note: p.review_note, featured: p.featured, specs: withKeys(p.specs), gallery: [...p.gallery], image: p.image };
}
function priceFrom(p) {
  const pr = p.price;
  return { mrp: pr ? String(pr.mrp) : "", ex_tax: pr ? String(pr.ex_tax) : "", sales_tax: pr ? String(pr.sales_tax) : "", effective_from: pr?.effective_from ?? "", note: "" };
}
const comparable = (d) => JSON.stringify({ ...d, specs: d.specs.map((s) => [s.label.trim(), s.value.trim()]), name: d.name.trim(), series: d.series.trim(), review_note: d.review_note.trim() });

// Whole numbers above 0 only; anything else is null.
const amount = (s) => (/^\d{1,9}$/.test(String(s).trim()) && Number(s) > 0 ? Number(s) : null);

function move(list, i, by) {
  const next = [...list];
  const j = i + by;
  if (j < 0 || j >= next.length) return list;
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export default function ProductEdit() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [details, setDetails] = useState(null);
  const [price, setPrice] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [msg, setMsg] = useState({ details: null, price: null }); // { type, text, reload? }
  const [busy, setBusy] = useState("");
  useAdminTitle(product ? `Edit ${product.model}` : "Edit product");

  const loadHistory = useCallback(() => adminApi(`/products/${encodeURIComponent(id)}/price-history`).then((d) => setHistory(d.history), () => {}), [id]);
  const load = useCallback(async () => {
    setLoadError("");
    try {
      const p = await adminApi(`/products/${encodeURIComponent(id)}`);
      setProduct(p);
      setDetails(detailsFrom(p));
      setPrice(priceFrom(p));
      setMsg({ details: null, price: null });
      loadHistory();
    } catch (e) {
      setLoadError(e.message);
    }
  }, [id, loadHistory]);
  useEffect(() => {
    load();
  }, [load]);

  const detailsDirty = useMemo(() => product && details && comparable(details) !== comparable(detailsFrom(product)), [product, details]);
  const priceDirty = useMemo(() => {
    if (!product || !price) return false;
    const base = priceFrom(product);
    return ["mrp", "ex_tax", "sales_tax", "effective_from"].some((k) => String(price[k]).trim() !== base[k]);
  }, [product, price]);
  useUnsavedChanges(Boolean(detailsDirty || priceDirty));

  if (loadError) return <Alert type="error">{loadError} <Link to="/admin/products">Back to products</Link></Alert>;
  if (!product || !details || !price) return <Loading />;

  // ---- live price check ----
  const mrp = amount(price.mrp);
  const exTax = amount(price.ex_tax);
  const tax = amount(price.sales_tax);
  const sum = exTax !== null && tax !== null ? exTax + tax : null;
  const priceOk = mrp !== null && sum === mrp && /^\d{4}-\d{2}-\d{2}$/.test(price.effective_from);

  const fail = (section, e) =>
    setMsg((m) => ({ ...m, [section]: { type: "error", text: e.message, reload: e.status === 409 } }));

  async function savePrice(e) {
    e.preventDefault();
    if (!priceOk) return;
    setBusy("price");
    try {
      const p = await adminApi(`/products/${encodeURIComponent(id)}/price`, {
        method: "PATCH",
        body: { mrp, ex_tax: exTax, sales_tax: tax, effective_from: price.effective_from, note: price.note.trim(), version: product.version },
      });
      setProduct(p);
      setPrice(priceFrom(p));
      setMsg((m) => ({ ...m, price: { type: "success", text: p.unchanged ? "Nothing changed: that is already the price." : `Price saved: ${formatPrice(p.price.mrp)}. The public site shows it within about a minute.` } }));
      loadHistory();
    } catch (err) {
      fail("price", err);
    } finally {
      setBusy("");
    }
  }

  async function saveDetails(e) {
    e.preventDefault();
    const base = detailsFrom(product);
    const now = { ...details, specs: details.specs.map((s) => [s.label.trim(), s.value.trim()]) };
    const was = { ...base, specs: base.specs.map((s) => [s.label, s.value]) };
    const body = { version: product.version };
    for (const k of ["name", "series", "review_note", "featured", "specs", "gallery", "image"]) {
      const value = typeof now[k] === "string" && k !== "image" ? now[k].trim() : now[k];
      if (JSON.stringify(value) !== JSON.stringify(was[k])) body[k] = value;
    }
    setBusy("details");
    try {
      const p = await adminApi(`/products/${encodeURIComponent(id)}`, { method: "PATCH", body });
      setProduct(p);
      setDetails(detailsFrom(p));
      setMsg((m) => ({ ...m, details: { type: "success", text: p.unchanged ? "Nothing changed." : "Details saved. The public site shows them within about a minute." } }));
    } catch (err) {
      fail("details", err);
    } finally {
      setBusy("");
    }
  }

  const setD = (patch) => setDetails((d) => ({ ...d, ...patch }));
  const setSpec = (i, patch) => setD({ specs: details.specs.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const specsValid = details.specs.every((s) => s.label.trim() && s.value.trim());
  const detailsValid = details.name.trim() && specsValid;

  // Main photo choices: the current main photo (if it isn't in the gallery) and every gallery photo.
  const photoChoices = [...new Set([product.image, ...details.gallery.map(stripSlash)].filter(Boolean))];

  const Message = ({ m }) =>
    m && (
      <Alert type={m.type} className="mt-4">
        {m.text}{" "}
        {m.reload && (
          <button type="button" className="cursor-pointer font-semibold underline" onClick={() => window.confirm("Reload and lose your unsaved changes?") && load()}>
            Reload
          </button>
        )}
      </Alert>
    );

  return (
    <>
      <p className="mb-2 text-sm"><Link to="/admin/products">← All products</Link></p>
      <PageTitle
        title={product.model}
        subtitle={`${product.category_name} · last updated ${formatDateTime(product.updated_at)}`}
        action={<a href={`/product/${product.id}`} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold">View on site ↗</a>}
      />

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_400px] lg:gap-6">
        {/* Price: first on phones, right-hand column on wide screens */}
        <div className="grid gap-5 lg:order-2 lg:sticky lg:top-24">
          <Card title="Price">
            <form onSubmit={savePrice} noValidate className="grid gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pr-ex" className={labelCls}>Price without tax (Rs)</label>
                  <input id="pr-ex" inputMode="numeric" value={price.ex_tax} onChange={(e) => setPrice({ ...price, ex_tax: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label htmlFor="pr-tax" className={labelCls}>Sales tax (Rs)</label>
                  <input id="pr-tax" inputMode="numeric" value={price.sales_tax} onChange={(e) => setPrice({ ...price, sales_tax: e.target.value })} className={inputCls} />
                </div>
              </div>
              <div>
                <label htmlFor="pr-mrp" className={labelCls}>MRP incl. sales tax (Rs)</label>
                <input id="pr-mrp" inputMode="numeric" value={price.mrp} onChange={(e) => setPrice({ ...price, mrp: e.target.value })} className={`${inputCls} text-lg font-bold`} />
              </div>

              <div aria-live="polite" className={`rounded-xl px-3.5 py-3 text-sm ${sum !== null && mrp !== null ? (sum === mrp ? "bg-[#ECFAF1] text-[#0B5B30]" : "bg-[#FFF1F0] text-[#9B1C1C]") : "bg-brand-50 text-muted"}`}>
                {sum === null || mrp === null ? (
                  "Enter whole numbers above 0 to check the total."
                ) : sum === mrp ? (
                  <>✓ {formatPrice(exTax)} + {formatPrice(tax)} = {formatPrice(sum)}, matches the MRP.</>
                ) : (
                  <>
                    ✗ {formatPrice(exTax)} + {formatPrice(tax)} = {formatPrice(sum)}, but the MRP is {formatPrice(mrp)}.{" "}
                    <button type="button" className="cursor-pointer font-semibold underline" onClick={() => setPrice({ ...price, mrp: String(sum) })}>
                      Use {formatPrice(sum)} as MRP
                    </button>
                  </>
                )}
              </div>

              <div>
                <label htmlFor="pr-date" className={labelCls}>Effective from</label>
                <input id="pr-date" type="date" value={price.effective_from} onChange={(e) => setPrice({ ...price, effective_from: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label htmlFor="pr-note" className={labelCls}>Note (optional, saved in the price history)</label>
                <input id="pr-note" maxLength={500} value={price.note} placeholder="e.g. New price list January" onChange={(e) => setPrice({ ...price, note: e.target.value })} className={inputCls} />
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Button type="submit" disabled={!priceDirty || !priceOk || busy === "price"}>{busy === "price" ? "Saving…" : "Save price"}</Button>
                <Button variant="outline" disabled={!priceDirty && !price.note} onClick={() => setPrice(priceFrom(product))}>Cancel</Button>
              </div>
              {priceDirty && <p className="text-[13px] font-semibold text-[#7A4A00]">Unsaved price changes.</p>}
            </form>
            <Message m={msg.price} />
          </Card>

          <Card title="Price history">
            {history.length === 0 ? (
              <p className="text-sm text-muted">No changes yet. The price came from the original price list.</p>
            ) : (
              <ol className="grid gap-3">
                {history.map((h) => (
                  <li key={h.id} className="rounded-xl border border-line p-3 text-sm">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <strong className="text-brand-900">{formatPrice(h.old_mrp) ?? "—"} → <span className="text-brand-600">{formatPrice(h.new_mrp)}</span></strong>
                      <span className="text-[12.5px] text-muted">{formatDateTime(h.changed_at)}</span>
                    </div>
                    <p className="mt-1 text-[13px] text-muted">
                      Without tax {formatPrice(h.new_ex_tax)} + tax {formatPrice(h.new_sales_tax)} · from {formatDate(h.new_effective_from)} · {h.source === "import" ? "CSV import" : "Edited"}
                    </p>
                    {h.note && <p className="mt-1 text-[13px]">“{h.note}”</p>}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <form onSubmit={saveDetails} noValidate className="grid gap-5 lg:order-1">
          <Card title="Details">
            <div className="grid gap-4">
              <div>
                <label htmlFor="pd-name" className={labelCls}>Name</label>
                <input id="pd-name" maxLength={120} value={details.name} onChange={(e) => setD({ name: e.target.value })} className={inputCls} aria-invalid={!details.name.trim()} />
                {!details.name.trim() && <p className="mt-1 text-[13px] text-[#9B1C1C]">The name cannot be empty.</p>}
              </div>
              <div>
                <label htmlFor="pd-series" className={labelCls}>Series</label>
                <input id="pd-series" maxLength={120} value={details.series} onChange={(e) => setD({ series: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label htmlFor="pd-note" className={labelCls}>Review note (internal, not shown on the site)</label>
                <textarea id="pd-note" rows={3} maxLength={2000} value={details.review_note} onChange={(e) => setD({ review_note: e.target.value })} className={inputCls} />
              </div>
              <label className="flex cursor-pointer items-center gap-2.5 text-[15px]">
                <input type="checkbox" checked={details.featured} onChange={(e) => setD({ featured: e.target.checked })} className="size-[18px] accent-brand-600" />
                Show in “Featured products” on the home page
              </label>
            </div>
          </Card>

          <Card title={`Specifications (${details.specs.length})`}>
            <ol className="grid gap-3">
              {details.specs.map((s, i) => (
                <li key={s.key} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-[minmax(120px,0.6fr)_1fr_auto] sm:items-start">
                  <input aria-label={`Row ${i + 1} label`} maxLength={80} value={s.label} placeholder="Label" onChange={(e) => setSpec(i, { label: e.target.value })} className={inputCls} />
                  <textarea aria-label={`Row ${i + 1} value`} rows={1} maxLength={1000} value={s.value} placeholder="Value" onChange={(e) => setSpec(i, { value: e.target.value })} className={`${inputCls} min-h-[46px]`} />
                  <div className="flex gap-1.5">
                    <button type="button" className={smallBtn} disabled={i === 0} onClick={() => setD({ specs: move(details.specs, i, -1) })} aria-label={`Move row ${i + 1} up`}>↑</button>
                    <button type="button" className={smallBtn} disabled={i === details.specs.length - 1} onClick={() => setD({ specs: move(details.specs, i, 1) })} aria-label={`Move row ${i + 1} down`}>↓</button>
                    <button type="button" className={`${smallBtn} hover:border-[#F5C2C0] hover:text-[#9B1C1C]`} onClick={() => setD({ specs: details.specs.filter((_, j) => j !== i) })} aria-label={`Remove row ${i + 1}`}>✕</button>
                  </div>
                </li>
              ))}
            </ol>
            {!specsValid && <p className="mt-3 text-[13px] text-[#9B1C1C]">Every row needs a label and a value (or remove the row).</p>}
            <button type="button" className={`${smallBtn} mt-3`} disabled={details.specs.length >= 60} onClick={() => setD({ specs: [...details.specs, { key: ++nextKey, label: "", value: "" }] })}>
              + Add row
            </button>
          </Card>

          <Card title="Photos">
            <p className="mb-3 text-sm text-muted">
              The <strong>main photo</strong> appears on product cards. The <strong>gallery order</strong> is the order on the product page. New photos can’t be uploaded here.
            </p>
            {photoChoices.length === 0 ? (
              <p className="text-sm text-muted">This product has no photos yet.</p>
            ) : (
              <>
                {product.image && !details.gallery.map(stripSlash).includes(product.image) && (
                  <label className="mb-3 flex cursor-pointer items-center gap-3 rounded-xl border border-line p-2.5 text-sm">
                    <input type="radio" name="main-photo" checked={details.image === product.image} onChange={() => setD({ image: product.image })} className="accent-brand-600" />
                    <img src={encodeURI(`/${product.image}`)} alt="" className="size-14 rounded-lg border border-line bg-white object-contain" />
                    <span>Current main photo (not in the gallery)</span>
                  </label>
                )}
                <ol className="grid gap-2">
                  {details.gallery.map((url, i) => (
                    <li key={url} className="flex items-center gap-3 rounded-xl border border-line p-2.5 text-sm">
                      <img src={encodeURI(url)} alt={`Gallery photo ${i + 1}`} className="size-14 flex-none rounded-lg border border-line bg-white object-contain" />
                      <span className="min-w-0 flex-1">
                        <strong className="block">Photo {i + 1}{i === 0 && " (shown first)"}</strong>
                        <label className="mt-1 inline-flex cursor-pointer items-center gap-1.5 text-[13px] text-muted">
                          <input type="radio" name="main-photo" checked={stripSlash(details.image) === stripSlash(url)} onChange={() => setD({ image: stripSlash(url) })} className="accent-brand-600" />
                          Main photo
                        </label>
                      </span>
                      <span className="flex gap-1.5">
                        <button type="button" className={smallBtn} disabled={i === 0} onClick={() => setD({ gallery: move(details.gallery, i, -1) })} aria-label={`Move photo ${i + 1} up`}>↑</button>
                        <button type="button" className={smallBtn} disabled={i === details.gallery.length - 1} onClick={() => setD({ gallery: move(details.gallery, i, 1) })} aria-label={`Move photo ${i + 1} down`}>↓</button>
                      </span>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </Card>

          <div className="sticky bottom-0 z-10 -mx-1 rounded-t-[18px] border border-line bg-white/95 p-4 shadow-lift backdrop-blur-md">
            <div className="flex flex-wrap items-center gap-2.5">
              <Button type="submit" disabled={!detailsDirty || !detailsValid || busy === "details"}>{busy === "details" ? "Saving…" : "Save details"}</Button>
              <Button variant="outline" disabled={!detailsDirty} onClick={() => setDetails(detailsFrom(product))}>Cancel</Button>
              {detailsDirty && <span className="text-[13px] font-semibold text-[#7A4A00]">Unsaved changes in details, specifications or photos.</span>}
            </div>
            <Message m={msg.details} />
          </div>
        </form>
      </div>
    </>
  );
}
