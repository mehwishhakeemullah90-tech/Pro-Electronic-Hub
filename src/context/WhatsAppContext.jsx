import { createContext, useContext, useRef, useState } from "react";
import { useMatch } from "react-router-dom";
import Button, { buttonClass } from "../components/Button";
import HoneypotField from "../components/HoneypotField";
import { CloseIcon, WhatsAppIcon } from "../components/Icons";
import OffersCheckbox from "../components/OffersCheckbox";
import { getProduct } from "../lib/catalog";
import { normalizePhone, saveLead, whatsappUrl } from "../lib/whatsapp";

const WhatsAppContext = createContext(null);
export const useWhatsApp = () => useContext(WhatsAppContext);

const field =
  "w-full rounded-xl border border-line bg-brand-50 px-3.5 py-3 text-base text-ink outline-none transition focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-400/15";
const labelCls = "mb-1.5 block text-[13.5px] font-semibold text-brand-900";

// Gives every page openChat(source), which asks for a name and number and then opens WhatsApp.
// source says which button opened the form (header, menu, floating, product_page, …); it is saved with the lead.
export function WhatsAppProvider({ children }) {
  const dialog = useRef(null);
  const [error, setError] = useState("");
  const [chatUrl, setChatUrl] = useState("");
  const source = useRef("other");
  const match = useMatch("/product/:id");
  const product = match ? getProduct(match.params.id) : null;

  function openChat(from) {
    source.current = typeof from === "string" ? from : "other";
    setError("");
    setChatUrl("");
    dialog.current.showModal();
  }

  function handleSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const name = data.get("name").trim();
    const phone = normalizePhone(data.get("phone"));
    if (!name) {
      setError("Please enter your name.");
      form.elements.name.focus();
      return;
    }
    if (!phone) {
      setError("Please enter a valid mobile number, for example 0300 1234567.");
      form.elements.phone.focus();
      return;
    }
    setError("");
    saveLead({ name, phone, offers: data.has("offers"), model: product?.model, productId: product?.id, source: source.current, website: data.get("website") || "" });

    const url = whatsappUrl(
      product
        ? `Hi Electronic Hub, I'm ${name}. I'm interested in ${product.name} (model ${product.model}).`
        : `Hi Electronic Hub, I'm ${name}. I have a question about your products.`,
    );
    window.open(url, "_blank", "noopener");
    setChatUrl(url);
  }

  return (
    <WhatsAppContext.Provider value={openChat}>
      {children}
      <dialog
        ref={dialog}
        aria-labelledby="wa-title"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto w-[calc(100%-32px)] max-w-[420px] rounded-[22px] bg-white p-0 text-ink shadow-float backdrop:bg-brand-900/60"
      >
        <div className="p-5 sm:p-7">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 id="wa-title" className="text-xl font-bold">Chat with us on WhatsApp</h2>
              <p className="mt-1.5 text-sm text-muted">
                {product ? `Ask us about model ${product.model}.` : "Tell us who you are and we'll open the chat."}
              </p>
            </div>
            <button type="button" onClick={() => dialog.current.close()} aria-label="Close" className="-mr-2 -mt-2 grid size-10 flex-none cursor-pointer place-items-center rounded-full text-muted hover:bg-brand-100">
              <CloseIcon />
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate className={chatUrl ? "hidden" : "grid gap-4"}>
            <div>
              <label htmlFor="wa-name" className={labelCls}>Your name</label>
              <input id="wa-name" name="name" type="text" autoComplete="name" maxLength={80} required className={field} />
            </div>
            <div>
              <label htmlFor="wa-phone" className={labelCls}>WhatsApp number</label>
              <input id="wa-phone" name="phone" type="tel" autoComplete="tel" placeholder="0300 1234567" maxLength={24} required className={field} />
            </div>
            <OffersCheckbox />
            <HoneypotField />
            <p role="alert" className="text-sm font-semibold text-[#B42318] empty:hidden">{error}</p>
            <Button type="submit" variant="whatsapp">
              <WhatsAppIcon /> Continue to WhatsApp
            </Button>
            <p className="text-[12.5px] text-muted">We save your name and number so we can follow up on your enquiry.</p>
            <p className="-mt-2 text-[12.5px] text-muted">We use your details only to reply to you and, if you tick the box, to send offers.</p>
          </form>

          {chatUrl && (
            <div role="status" className="grid gap-4">
              <p>Your chat should now be open. Press send in WhatsApp to message us.</p>
              <a href={chatUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("whatsapp", "md", "hover:text-white")}>
                <WhatsAppIcon /> Open WhatsApp again
              </a>
            </div>
          )}
        </div>
      </dialog>
    </WhatsAppContext.Provider>
  );
}
