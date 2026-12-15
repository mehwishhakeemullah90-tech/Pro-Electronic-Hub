import { Link, useParams } from "react-router-dom";
import HelpBand from "../components/HelpBand";
import PageHero from "../components/PageHero";
import ProductCard from "../components/ProductCard";
import SectionHead from "../components/SectionHead";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { getCategory, productsIn } from "../lib/catalog";
import NotFound from "./NotFound";

export default function Category() {
  const { slug } = useParams();
  const c = getCategory(slug);
  useDocumentTitle(c?.name);
  if (!c) return <NotFound />;
  const list = productsIn(c.slug);

  return (
    <>
      <PageHero title={c.name} subtitle={c.description} crumbs={[{ label: "Home", to: "/" }, { label: "Products", to: "/products" }, { label: c.name }]} />
      <section className="section-y bg-brand-100">
        <div className="wrap">
          <SectionHead eyebrow={`${list.length} models`} title={`${c.name} range`} action={<Link to="/compare" className="whitespace-nowrap text-[15px] font-semibold">Compare models →</Link>} />
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
            {list.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>
      <HelpBand />
    </>
  );
}
