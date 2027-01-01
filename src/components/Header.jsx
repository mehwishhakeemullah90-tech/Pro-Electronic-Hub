import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useCompare } from "../context/CompareContext";
import { useWhatsApp } from "../context/WhatsAppContext";
import Button from "./Button";
import { CloseIcon, CompareIcon, MenuIcon, SearchIcon, WhatsAppIcon } from "./Icons";
import Logo from "./Logo";
import SearchField from "./SearchField";

const NAV = [
  { to: "/", label: "Home", end: true },
  { to: "/products", label: "Products", match: ["/products", "/category", "/product/"] },
  { to: "/compare", label: "Compare" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

const iconBtn =
  "relative grid size-10 flex-none sm:size-[42px] cursor-pointer place-items-center rounded-xl border border-line bg-white text-brand-900 transition hover:border-brand-400 hover:text-brand-600";

// Round WhatsApp icon for phones, in the site's WhatsApp green (same as the floating button).
const waIconBtn =
  "grid size-10 flex-none cursor-pointer place-items-center rounded-full bg-[#0F7A3E] text-white transition duration-200 hover:-translate-y-0.5 hover:bg-[#0B6331] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-400/30 sm:size-[42px] md:hidden";

export default function Header() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { ids } = useCompare();
  const openChat = useWhatsApp(); // same form and flow as the floating WhatsApp button
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState("");
  const searchRef = useRef(null);

  // Close menus whenever the page changes
  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  const isActive = (item, navActive) => (item.match ? item.match.some((m) => pathname.startsWith(m)) : navActive);

  function submitSearch(e) {
    e.preventDefault();
    navigate(`/products${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
    setQ("");
  }

  return (
    <>
      <div className="bg-brand-900 text-[12.5px] text-sky-soft">
        <div className="wrap flex flex-wrap justify-between gap-3 py-[7px]">
          <span>Official Haier home appliances – refrigerators, ACs, washing machines, LED TVs &amp; deep freezers</span>
          <span className="hidden sm:inline">
            <Link to="/contact" className="text-sky-soft hover:text-white">Contact</Link>
          </span>
        </div>
      </div>

      <header className="sticky top-0 z-50 border-b border-line bg-white/95 backdrop-blur-md">
        <div className="wrap relative flex h-[72px] items-center gap-3 sm:gap-5">
          <Logo />
          <nav
            id="main-nav"
            aria-label="Main"
            className={`${menuOpen ? "flex" : "hidden"} absolute inset-x-0 top-[72px] flex-col border-b border-line bg-white px-6 pb-5 pt-3 shadow-soft lg:static lg:ml-auto lg:flex lg:flex-row lg:gap-1 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none`}
          >
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive: a }) =>
                  `rounded-[10px] px-3 py-3 text-[15px] font-medium transition lg:px-2 lg:py-2 lg:text-sm xl:px-3 xl:text-[14.5px] ${
                    isActive(item, a) ? "bg-brand-100 text-brand-600" : "text-ink hover:bg-brand-100 hover:text-brand-600"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Button variant="whatsapp" className="mt-3 lg:hidden" aria-label="Chat with Electronic Hub on WhatsApp" onClick={() => { setMenuOpen(false); openChat("menu"); }}>
              <WhatsAppIcon /> WhatsApp us
            </Button>
          </nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2 lg:ml-0">
            <button type="button" className={iconBtn} aria-label="Search products" aria-expanded={searchOpen} onClick={() => setSearchOpen((o) => !o)}>
              <SearchIcon />
            </button>
            <Link to="/compare" className={iconBtn} aria-label={`Compare products (${ids.length} selected)`}>
              <CompareIcon />
              {ids.length > 0 && (
                <span className="absolute -right-1.5 -top-1.5 grid h-[19px] min-w-[19px] place-items-center rounded-full bg-brand-600 px-1 text-[11px] font-bold text-white">
                  {ids.length}
                </span>
              )}
            </Link>
            {/* Phones: round icon only. Tablet and desktop: full button, where "Find a dealer" used to be. */}
            <button type="button" onClick={() => openChat("header")} aria-label="Chat with Electronic Hub on WhatsApp" className={waIconBtn}>
              <WhatsAppIcon />
            </button>
            <span className="hidden md:block">
              <Button variant="whatsapp" size="sm" className="whitespace-nowrap" aria-label="Chat with Electronic Hub on WhatsApp" onClick={() => openChat("header")}>
                <WhatsAppIcon className="size-4" /> WhatsApp us
              </Button>
            </span>
            <button
              type="button"
              className={`${iconBtn} lg:hidden`}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="main-nav"
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="border-t border-line bg-white">
            <form role="search" onSubmit={submitSearch} className="wrap flex gap-2.5 py-3.5">
              <SearchField value={q} onChange={setQ} inputRef={searchRef} />
              <Button type="submit">Search</Button>
            </form>
          </div>
        )}
      </header>
    </>
  );
}
