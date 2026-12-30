import { Link } from "react-router-dom";
import { useWhatsApp } from "../context/WhatsAppContext";
import { CATEGORIES } from "../lib/catalog";
import { WHATSAPP_DISPLAY } from "../lib/whatsapp";
import Logo from "./Logo";

const linkCls = "text-sky-soft hover:text-white";
const Todo = () => <span className="italic text-[#9CC3FF]">to be added</span>;

export default function Footer() {
  const openChat = useWhatsApp();
  return (
    <footer className="bg-grad-dark pt-16 text-[14.5px] text-sky-soft">
      <div className="wrap grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          {/* White rounded badge so the dark-blue part of the EH icon stands out on the dark footer. */}
          <div className="mb-3.5 inline-flex rounded-[14px] bg-white px-3.5 py-2.5 shadow-soft">
            <Logo size="h-8" />
          </div>
          <p>Official Haier home appliances for every corner of your home, available through authorised dealers.</p>
        </div>
        <div>
          <h4 className="mb-3.5 text-sm uppercase tracking-[0.08em] text-white">Products</h4>
          <ul className="grid gap-2">
            {CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link to={`/category/${c.slug}`} className={linkCls}>{c.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="mb-3.5 text-sm uppercase tracking-[0.08em] text-white">Support</h4>
          <ul className="grid gap-2">
            <li><Link to="/contact" className={linkCls}>Contact us</Link></li>
            <li><Link to="/dealers" className={linkCls}>Dealer locator</Link></li>
            <li><Link to="/compare" className={linkCls}>Compare products</Link></li>
            <li><Link to="/about" className={linkCls}>About us</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3.5 text-sm uppercase tracking-[0.08em] text-white">Get in touch</h4>
          {/* TODO: add real contact details before launch */}
          <ul className="grid gap-2">
            <li>Address: <Todo /></li>
            <li>Phone: <Todo /></li>
            <li>
              WhatsApp:{" "}
              <button type="button" onClick={openChat} className={`cursor-pointer underline ${linkCls}`}>{WHATSAPP_DISPLAY}</button>
            </li>
            <li>Email: <Todo /></li>
            <li>Hours: <Todo /></li>
          </ul>
        </div>
      </div>
      <div className="mt-11 border-t border-white/15 py-[18px] text-center text-[13px]">
        <div className="wrap">© {new Date().getFullYear()} Electronic Hub. All rights reserved. Haier is a trademark of its owner.</div>
      </div>
    </footer>
  );
}
