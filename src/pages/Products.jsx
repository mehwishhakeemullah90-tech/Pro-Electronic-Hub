import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import HelpBand from "../components/HelpBand";
import PageHero from "../components/PageHero";
import ProductCard from "../components/ProductCard";
import SearchField from "../components/SearchField";
import SortSelect from "../components/SortSelect";
import Tabs from "../components/Tabs";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { CATEGORIES, PRODUCTS, matchesQuery, productsIn, sortProducts } from "../lib/catalog";

export default function Products() {
  useDocumentTitle("All products");
  // Search and category live in the URL, e.g. /products?q=HRF-438&cat=refrigerators
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const cat = params.get("cat") || "all";
  const sort = params.get("sort") || "default";

  function update(key, value) {
    const next = new URLSearchParams(params);
    if (value && value !== "all" && value !== "default") next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  const list = useMemo(() => sortProducts(PRODUCTS.filter((p) => (cat === "all" || p.category === cat) && matchesQuery(p, q)), sort), [q, cat, sort]);
  const tabs = [{ value: "all", label: `All (${PRODUCTS.length})` }, ...CATEGORIES.map((c) => ({ value: c.slug, label: `${c.name} (${productsIn(c.slug).length})` }))];

  return (
    <>
      <PageHero title="All products" subtitle="Browse every Haier model in our catalogue, or search by model number." crumbs={[{ label: "Home", to: "/" }, { label: "Products" }]} />
      <section className="section-y">
        <div className="wrap">
          <div className="mb-[18px] flex flex-wrap items-center justify-between gap-3">
            <form role="search" className="flex max-w-[520px] flex-[1_1_340px]" onSubmit={(e) => e.preventDefault()}>
              <SearchField value={q} onChange={(v) => update("q", v)} />
            </form>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <SortSelect value={sort} onChange={(v) => update("sort", v)} />
              <strong className="text-muted" aria-live="polite">
                {list.length} {list.length === 1 ? "product" : "products"}
              </strong>
            </div>
          </div>
          <Tabs items={tabs} value={cat} onChange={(v) => update("cat", v)} label="Filter by category" />
          {list.length ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
              {list.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <EmptyState>No products match “{q}”. Try a model number such as HRF-438 or H55.</EmptyState>
          )}
        </div>
      </section>
      <HelpBand />
    </>
  );
}
