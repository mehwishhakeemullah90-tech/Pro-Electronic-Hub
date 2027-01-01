import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button, { ButtonLink } from "../components/Button";
import CategoryCard from "../components/CategoryCard";
import EmptyState from "../components/EmptyState";
import HelpBand from "../components/HelpBand";
import { ChatIcon, CompareIcon, LeafIcon, ShieldIcon, StoreIcon, ToolIcon } from "../components/Icons";
import InfoCard from "../components/InfoCard";
import ProductCard from "../components/ProductCard";
import ProductImage from "../components/ProductImage";
import Reveal from "../components/Reveal";
import SearchField from "../components/SearchField";
import SectionHead, { Eyebrow } from "../components/SectionHead";
import Tabs from "../components/Tabs";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { CATEGORIES, FEATURED, PRODUCTS, getCategory, getProduct, imageUrl, productsIn } from "../lib/catalog";

const arrowLink = "whitespace-nowrap text-[15px] font-semibold";

// Hero background: products on glowing platforms. WebP in three widths, JPG for browsers without WebP;
// the original is hero-products-bg.jpg. Its size and position are set by the hero-photo class (index.css):
// from 1280px the products stand to the right of the text, below that under the button. Either way the
// platforms sit just above the search card and only plain floor goes behind the card.
// index.html preloads the same srcset/sizes on the home page: keep the two in sync.
// (Older backgrounds hero-bg.* and the fridge cut-outs stay in public/images/hero/ for later.)
const HERO_BG_SRCSET = "/images/hero/hero-products-768.webp 768w, /images/hero/hero-products-1280.webp 1280w, /images/hero/hero-products-2048.webp 2048w";
const HERO_BG_SIZES = "(min-width: 1280px) 1150px, (min-width: 576px) 720px, 129vw";

function Hero() {
  return (
    // Bottom padding (hero-products in index.css) = the search card's overlap (48px, see QuickBar's -mt-12) + 36px of clear space under the button
    // (below 1280px, plus room for the products under the button: see hero-photo in index.css).
    <section className="hero-products relative overflow-hidden pt-[20px] text-white">
      {/* Width and height attributes give the image its shape before it loads, so nothing moves. */}
      <picture>
        <source type="image/webp" srcSet={HERO_BG_SRCSET} sizes={HERO_BG_SIZES} />
        <img src="/images/hero/hero-products-fallback.jpg" alt="" width={2048} height={988} fetchPriority="high"
          className="hero-photo pointer-events-none absolute select-none" />
      </picture>
      {/* Laptops: soft dark blue on the left, behind the text only (it fades out before the products start). */}
      <div aria-hidden="true" className="absolute inset-0 hidden xl:block xl:bg-[linear-gradient(90deg,rgb(1_36_112/0.6),rgb(1_36_112/0.3)_30%,transparent_46%)]" />
      <div className="wrap relative z-[1]">
        <div className="lg:max-w-[600px]">
          <span className="mb-[18px] inline-block rounded-full border border-white/28 bg-white/16 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.1em]">
            Haier home appliances
          </span>
          <h1 className="mb-4 text-[clamp(2.3rem,5vw,3.7rem)] font-extrabold tracking-[-0.02em] text-white">Smart appliances for every corner of your home.</h1>
          <p className="max-w-[520px] text-[clamp(1rem,1.5vw,1.15rem)] text-[#EAF5FF]">
            Refrigerators, air conditioners, washing machines, LED TVs and deep freezers – browse {PRODUCTS.length} Haier models.
          </p>
          <div className="mt-[26px] flex flex-wrap gap-3">
            <ButtonLink to="/category/refrigerators" variant="white">Explore refrigerators →</ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}

function QuickBar() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const links = [
    { to: "/contact", label: "Product enquiry", icon: ChatIcon },
    { to: "/compare", label: "Compare", icon: CompareIcon },
  ];
  return (
    <div className="relative z-[5] -mt-12">
      <div className="wrap">
        <div className="grid items-center gap-6 rounded-[22px] border border-line bg-white p-4 shadow-lift sm:px-6 sm:py-5 lg:grid-cols-[1.4fr_1fr]">
          <form
            role="search"
            className="flex min-w-0 flex-col gap-2.5 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              navigate(`/products${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
            }}
          >
            <SearchField value={q} onChange={setQ} />
            <Button type="submit">Search</Button>
          </form>
          <div className="grid grid-cols-2 gap-2">
            {links.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className="flex flex-col items-center gap-1.5 rounded-[14px] px-1.5 py-2.5 text-center text-[11.5px] font-semibold text-brand-900 hover:bg-brand-100 hover:text-brand-600 sm:text-[12.5px]">
                <Icon className="size-[22px] text-brand-600" />
                {label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Featured() {
  const [tab, setTab] = useState("all");
  const tabs = [{ value: "all", label: "All" }, ...CATEGORIES.map((c) => ({ value: c.slug, label: c.name }))];
  const cards =
    tab === "all"
      ? FEATURED.map((f) => <ProductCard key={f.id} product={getProduct(f.id)} title={f.title} points={f.points} />)
      : productsIn(tab).slice(0, 8).map((p) => <ProductCard key={p.id} product={p} />);
  const more = tab === "all" ? { to: "/products", label: `View all ${PRODUCTS.length} products →` } : { to: `/category/${tab}`, label: `View all ${getCategory(tab).name.toLowerCase()} →` };

  return (
    <section className="section-y bg-brand-100">
      <div className="wrap">
        <SectionHead eyebrow="Featured products" title="Explore our appliance range" action={<Link to={more.to} className={arrowLink}>{more.label}</Link>} />
        <Tabs items={tabs} value={tab} onChange={setTab} label="Filter featured products" />
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">{cards}</div>
      </div>
    </section>
  );
}

function Promo({ to, eyebrow, title, text, product, dark }) {
  const p = getProduct(product);
  return (
    <Reveal>
      <Link
        to={to}
        className={`relative flex h-full min-h-[210px] flex-col-reverse items-start justify-between gap-5 overflow-hidden rounded-3xl p-6 transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:flex-row sm:items-center sm:p-8 ${
          dark ? "bg-grad text-white hover:text-white" : "border border-line bg-brand-100 text-ink hover:text-ink"
        }`}
      >
        <div>
          <Eyebrow className={dark ? "!text-sky-soft" : ""}>{eyebrow}</Eyebrow>
          <h3 className={`mb-2 text-[clamp(1.35rem,2.3vw,1.8rem)] font-extrabold ${dark ? "text-white" : ""}`}>{title}</h3>
          <p className={`mb-3 ${dark ? "text-[#EAF5FF]" : "text-muted"}`}>{text}</p>
          <strong className={dark ? "text-white" : "text-brand-600"}>Explore range →</strong>
        </div>
        <div className="grid size-[130px] flex-none place-items-center rounded-full bg-white p-[22px] shadow-[0_20px_40px_rgb(3_30_80/0.2)] sm:size-[170px]">
          <ProductImage src={imageUrl(p)} alt={p.name} />
        </div>
      </Link>
    </Reveal>
  );
}

export default function Home() {
  useDocumentTitle(null);
  return (
    <>
      <Hero />
      <QuickBar />

      <section className="section-y">
        <div className="wrap">
          <SectionHead eyebrow="Shop by category" title="Appliances for every corner of your home" action={<Link to="/products" className={arrowLink}>All products →</Link>} />
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-5">
            {CATEGORIES.map((c) => (
              <CategoryCard key={c.slug} category={c} />
            ))}
          </div>
        </div>
      </section>

      <Featured />

      <section className="section-y">
        <div className="wrap grid gap-6 lg:grid-cols-2">
          <Promo dark to="/category/air-conditioners" eyebrow="Air conditioners" title="DC Inverter Air Conditioners" text="Split, solar hybrid, cabinet and cassette models." product="hsu-19lfcm-023dc-w" />
          <Promo to="/category/led-tvs" eyebrow="Smart entertainment" title="4K QLED Google TVs" text={'From 40" Full HD to 100" Mini QLED.'} product="h55s85gux" />
        </div>
      </section>

      <section className="pb-[clamp(56px,8vw,88px)]">
        <div className="wrap">
          <SectionHead center eyebrow="Why Electronic Hub" title="Quality appliances, backed by real support" />
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            <InfoCard icon={ShieldIcon} title="Genuine products">Every product comes with official warranty details.</InfoCard>
            <InfoCard icon={ToolIcon} title="After-sales support">Help with installation, service and warranty questions.</InfoCard>
            <InfoCard icon={LeafIcon} title="Energy-efficient range">Appliances chosen to help keep running costs down.</InfoCard>
            <InfoCard icon={StoreIcon} title="Clear, official prices">See the official MRP for every model before you buy.</InfoCard>
          </div>
        </div>
      </section>

      <section className="section-y bg-brand-100">
        <div className="wrap">
          <SectionHead eyebrow="Service & support" title="We are here after you buy" />
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-5">
            {[
              { icon: ChatIcon, title: "Product enquiry", text: "Ask about a model, availability or which appliance suits your home.", to: "/contact", cta: "Contact us →" },
              { icon: ToolIcon, title: "Request a service", text: "Get help with installation, repair or maintenance.", to: "/contact", cta: "Get started →" },
            ].map((s) => (
              <InfoCard key={s.title} icon={s.icon} title={s.title}>
                <p>{s.text}</p>
                <Link to={s.to} className="mt-3.5 inline-block font-semibold">{s.cta}</Link>
              </InfoCard>
            ))}
          </div>
        </div>
      </section>

      <section className="section-y">
        <div className="wrap">
          <SectionHead eyebrow="News & updates" title="Latest from Electronic Hub" />
          {/* TODO: add real news cards here, or remove this section */}
          <EmptyState>News articles will appear here once you add them.</EmptyState>
        </div>
      </section>

      <HelpBand />
    </>
  );
}

