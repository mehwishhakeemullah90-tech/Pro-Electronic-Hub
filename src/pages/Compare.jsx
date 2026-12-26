import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import HelpBand from "../components/HelpBand";
import PageHero from "../components/PageHero";
import ProductImage from "../components/ProductImage";
import SpecValue from "../components/SpecValue";
import { useCompare } from "../context/CompareContext";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { CATEGORIES, COMPARE_MAX, formatPrice, getCategory, getProduct, imageUrl, productsIn } from "../lib/catalog";

const selectCls =
  "w-full flex-[1_1_220px] rounded-xl border border-line bg-white px-3.5 py-3 text-[14.5px] text-ink outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-400/15";

export default function Compare() {
  useDocumentTitle("Compare products");
  const { ids, replace } = useCompare();
  const [params] = useSearchParams();

  // Shareable link: /compare?ids=hrf-438ifga,hrf-578tbg
  useEffect(() => {
    const fromUrl = (params.get("ids") || "").split(",").filter(Boolean);
    if (fromUrl.length) replace(fromUrl);
  }, [params, replace]);

  const list = ids.map(getProduct).filter(Boolean);
  const labels = [...new Set(list.flatMap((p) => p.specs.map((s) => s[0])))];

  function setSlot(i, id) {
    const next = ids.filter((x) => x !== id);
    if (id) next[i] = id;
    else next.splice(i, 1);
    replace(next.filter(Boolean));
  }

  return (
    <>
      <PageHero title="Compare products" subtitle={`Choose up to ${COMPARE_MAX} models to see their official specifications side by side.`} crumbs={[{ label: "Home", to: "/" }, { label: "Compare" }]} />
      <section className="section-y">
        <div className="wrap">
          <div className="mb-6 flex flex-wrap gap-3">
            {Array.from({ length: COMPARE_MAX }, (_, i) => (
              <div key={i} className="flex-[1_1_220px]">
                <label htmlFor={`cmp${i}`} className="sr-only">Product {i + 1}</label>
                <select id={`cmp${i}`} className={selectCls} value={ids[i] || ""} onChange={(e) => setSlot(i, e.target.value)}>
                  <option value="">Choose a product…</option>
                  {CATEGORIES.map((c) => (
                    <optgroup key={c.slug} label={c.name}>
                      {productsIn(c.slug).map((p) => (
                        <option key={p.id} value={p.id}>{p.model}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            ))}
          </div>

          {list.length === 0 ? (
            <EmptyState>
              Choose up to {COMPARE_MAX} products above, or tap <strong>Compare</strong> on any product card.
            </EmptyState>
          ) : (
            <div className="overflow-x-auto rounded-[18px] border border-line">
              <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line bg-brand-50 text-left">
                    <th scope="col" className="px-4 py-3.5 align-top">Product</th>
                    {list.map((p) => (
                      <th key={p.id} scope="col" className="px-4 py-3.5 align-top font-normal">
                        <div className="grid gap-2.5">
                          <Link to={`/product/${p.id}`} className="block aspect-square w-[120px] overflow-hidden rounded-xl border border-line bg-white">
                            <ProductImage src={imageUrl(p)} alt={p.name} className="p-2" />
                          </Link>
                          <Link to={`/product/${p.id}`} className="font-bold">{p.model}</Link>
                          <span className="text-[13px] text-muted">{getCategory(p.category).name} · {p.series}</span>
                          <button type="button" onClick={() => replace(ids.filter((x) => x !== p.id))} className="cursor-pointer justify-self-start text-[13px] font-semibold text-muted hover:text-brand-600">
                            Remove
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {list.some((p) => formatPrice(p.price?.mrp)) && (
                    <tr className="border-b border-line">
                      <th scope="row" className="w-[170px] bg-brand-50 px-4 py-3.5 text-left align-top font-semibold text-brand-900">MRP</th>
                      {list.map((p) => (
                        <td key={p.id} className="px-4 py-3.5 align-top font-bold text-brand-600">
                          {formatPrice(p.price?.mrp) ?? <span className="font-normal text-muted">—</span>}
                        </td>
                      ))}
                    </tr>
                  )}
                  {labels.map((label) => (
                    <tr key={label} className="border-b border-line last:border-0">
                      <th scope="row" className="w-[170px] bg-brand-50 px-4 py-3.5 text-left align-top font-semibold text-brand-900">{label}</th>
                      {list.map((p) => {
                        const vals = p.specs.filter((s) => s[0] === label).map((s) => s[1]);
                        return (
                          <td key={p.id} className="px-4 py-3.5 align-top">
                            {vals.length ? vals.map((v, i) => <div key={i}><SpecValue value={v} /></div>) : <span className="text-muted">—</span>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
      <HelpBand />
    </>
  );
}
