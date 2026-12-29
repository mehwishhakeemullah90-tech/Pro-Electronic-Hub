import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { buttonClass } from "../../components/Button";
import { SearchIcon } from "../../components/Icons";
import { formatPrice } from "../../lib/catalog";
import { adminApi } from "../api";
import { Alert, Loading, PageTitle, formatDateTime, inputCls, useAdminTitle } from "../ui";

const SORTS = [
  ["default", "Catalogue order"],
  ["model", "Model A–Z"],
  ["mrp_asc", "MRP low to high"],
  ["mrp_desc", "MRP high to low"],
  ["updated_desc", "Recently updated"],
];
const CATEGORIES = [
  ["", "All categories"], ["refrigerators", "Refrigerators"], ["air-conditioners", "Air Conditioners"],
  ["washing-machines", "Washing Machines"], ["led-tvs", "LED TVs"], ["deep-freezers", "Deep Freezers"],
];

export default function ProductList() {
  useAdminTitle("Products");
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const category = params.get("category") || "";
  const sort = params.get("sort") || "default";
  const [search, setSearch] = useState(q);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value && !(key === "sort" && value === "default")) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  // Search as you type, a moment after typing stops.
  useEffect(() => {
    const t = setTimeout(() => search !== q && update("q", search.trim()), 250);
    return () => clearTimeout(t);
  });

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({ ...(q && { q }), ...(category && { category }), sort });
    adminApi(`/products?${qs}`).then((d) => active && (setRows(d.products), setError("")), (e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [q, category, sort]);

  return (
    <>
      <PageTitle title="Products" subtitle={rows ? `${rows.length} ${rows.length === 1 ? "product" : "products"}` : " "} />
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <label className="relative">
          <span className="sr-only">Search products</span>
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search model, name or series…" className={`${inputCls} pl-10`} />
        </label>
        <label>
          <span className="sr-only">Category</span>
          <select value={category} onChange={(e) => update("category", e.target.value)} className={inputCls}>
            {CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label>
          <span className="sr-only">Sort</span>
          <select value={sort} onChange={(e) => update("sort", e.target.value)} className={inputCls}>
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>
      <Alert type="error" className="mb-4">{error}</Alert>
      {!rows ? (
        <Loading />
      ) : rows.length === 0 ? (
        <div className="rounded-[18px] border border-dashed border-[#BCD6F7] bg-white px-6 py-9 text-center text-muted">No products match “{q}”.</div>
      ) : (
        <>
        {/* Phones: one card per product */}
        <ul className="grid grid-cols-1 gap-3 sm:hidden">
          {rows.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-[14px] border border-line bg-white p-4 shadow-soft">
              <div className="min-w-0 flex-1">
                <span className="block font-bold text-brand-900">{p.model}</span>
                <span className="block truncate text-[13px] text-muted">{p.category_name} · {p.series}</span>
                <span className="mt-1 block text-sm font-semibold text-brand-600">{formatPrice(p.mrp) ?? "—"}</span>
                <span className="block text-xs text-muted">Updated {formatDateTime(p.updated_at)}</span>
              </div>
              <Link to={`/admin/products/${p.id}`} className={buttonClass("outline", "sm")} aria-label={`Edit ${p.model}`}>Edit</Link>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto rounded-[18px] border border-line bg-white shadow-soft sm:block">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line bg-brand-50 text-left text-[13px] text-brand-900">
                <th scope="col" className="px-4 py-3 font-semibold">Model</th>
                <th scope="col" className="px-4 py-3 font-semibold">Category</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">MRP</th>
                <th scope="col" className="px-4 py-3 font-semibold">Last updated</th>
                <th scope="col" className="px-4 py-3"><span className="sr-only">Edit</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-b border-line last:border-0 hover:bg-brand-50/60">
                  <td className="px-4 py-3">
                    <span className="block font-bold text-brand-900">{p.model}</span>
                    <span className="block max-w-[280px] truncate text-[13px] text-muted">{p.series}</span>
                  </td>
                  <td className="px-4 py-3">{p.category_name}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-brand-600">{formatPrice(p.mrp) ?? <span className="text-muted">—</span>}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted">{formatDateTime(p.updated_at)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`/admin/products/${p.id}`} className={buttonClass("outline", "sm")} aria-label={`Edit ${p.model}`}>Edit</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </>
  );
}
