import { Link, useParams } from "react-router-dom";
import Button, { buttonClass, ButtonLink } from "../components/Button";
import CompareButton from "../components/CompareButton";
import EmptyState from "../components/EmptyState";
import HelpBand from "../components/HelpBand";
import { WhatsAppIcon } from "../components/Icons";
import PageHero from "../components/PageHero";
import ProductCard from "../components/ProductCard";
import ProductGallery from "../components/ProductGallery";
import SectionHead from "../components/SectionHead";
import SpecValue from "../components/SpecValue";
import { useWhatsApp } from "../context/WhatsAppContext";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { formatPrice, getCategory, getProduct, priceBreakdown, priceListDate, productPhotos, productsIn } from "../lib/catalog";

export default function ProductDetail() {
  const { id } = useParams();
  const p = getProduct(id);
  const openChat = useWhatsApp();
  useDocumentTitle(p?.name ?? "Product not found");

  if (!p)
    return (
      <>
        <PageHero title="Product not found" crumbs={[{ label: "Home", to: "/" }, { label: "Products", to: "/products" }]} />
        <section className="section-y">
          <div className="wrap">
            <EmptyState>
              This product could not be found. <Link to="/products">Browse all products</Link>.
            </EmptyState>
          </div>
        </section>
      </>
    );

  const c = getCategory(p.category);
  const price = formatPrice(p.price?.mrp);
  const breakdown = priceBreakdown(p);
  const listDate = priceListDate();
  const related = productsIn(p.category).filter((x) => x.id !== p.id).slice(0, 4);

  return (
    <>
      <PageHero
        title={p.name}
        subtitle={`${p.series} · ${c.name.replace(/s$/, "")}`}
        crumbs={[{ label: "Home", to: "/" }, { label: "Products", to: "/products" }, { label: c.name, to: `/category/${c.slug}` }, { label: p.model }]}
      />

      <section className="section-y">
        <div className="wrap grid items-start gap-7 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
          <ProductGallery key={p.id} photos={productPhotos(p)} name={p.name} />

          <div>
            <span className="text-[13px] font-bold uppercase tracking-[0.08em] text-brand-600">{p.series}</span>
            <h2 className="mb-1 mt-1.5 text-2xl font-bold">Model {p.model}</h2>
            {price && (
              <div className="mb-3 mt-3">
                <p className="text-[clamp(1.9rem,4vw,2.4rem)] font-extrabold leading-tight text-brand-600">{price}</p>
                <p className="mt-1 text-[13px] text-muted">
                  MRP incl. sales tax{listDate && ` · Price list effective ${listDate}`} · Dealer prices may vary
                </p>
              </div>
            )}
            <p className="text-muted">The specifications below are taken from Haier Pakistan’s official product page.</p>

            <div className="mb-[30px] mt-[22px] flex flex-wrap items-center gap-2.5">
              <Button variant="whatsapp" onClick={openChat}>
                <WhatsAppIcon /> Ask on WhatsApp
              </Button>
              <ButtonLink to={`/contact?model=${encodeURIComponent(p.model)}`}>Enquire about this model</ButtonLink>
              <Link to="/dealers" className={buttonClass("outline", "md")}>Find a dealer</Link>
              <CompareButton id={p.id} />
            </div>

            <div className="overflow-hidden rounded-[14px] border border-line">
              <table className="w-full border-collapse text-[14.5px]">
                <caption className="sr-only">Specifications</caption>
                <tbody>
                  {breakdown && (
                    <tr className="border-b border-line">
                      <th scope="row" className="w-2/5 bg-brand-50 px-4 py-3 text-left align-top font-semibold text-brand-900 sm:w-[34%]">Price</th>
                      <td className="px-4 py-3 align-top">{breakdown}</td>
                    </tr>
                  )}
                  {p.specs.map(([label, value], i) => (
                    <tr key={i} className="border-b border-line last:border-0">
                      <th scope="row" className="w-2/5 bg-brand-50 px-4 py-3 text-left align-top font-semibold text-brand-900 sm:w-[34%]">{label}</th>
                      <td className="px-4 py-3 align-top">
                        <SpecValue value={value} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3.5 text-[13px] text-muted">
              Source:{" "}
              <a href={p.officialPage} target="_blank" rel="noopener noreferrer">
                Haier Pakistan official product page
              </a>
            </p>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section-y bg-brand-100">
          <div className="wrap">
            <SectionHead
              eyebrow="More in this category"
              title="You may also like"
              action={<Link to={`/category/${c.slug}`} className="whitespace-nowrap text-[15px] font-semibold">All {c.name.toLowerCase()} →</Link>}
            />
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
              {related.map((x) => (
                <ProductCard key={x.id} product={x} />
              ))}
            </div>
          </div>
        </section>
      )}
      <HelpBand />
    </>
  );
}
