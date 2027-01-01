import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import Button, { buttonClass } from "../components/Button";
import { HeadsetIcon } from "../components/Icons";
import InfoCard from "../components/InfoCard";
import HoneypotField from "../components/HoneypotField";
import OffersCheckbox from "../components/OffersCheckbox";
import PageHero from "../components/PageHero";
import { useWhatsApp } from "../context/WhatsAppContext";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { CATEGORIES, productsIn } from "../lib/catalog";
import { normalizePhone, saveLead, WHATSAPP_DISPLAY, whatsappUrl } from "../lib/whatsapp";

const field =
  "w-full rounded-xl border border-line bg-brand-50 px-3.5 py-3 text-[15px] text-ink outline-none transition focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-400/15";
const labelCls = "mb-1.5 block text-[13.5px] font-semibold text-brand-900";

export default function Contact() {
  useDocumentTitle("Contact us");
  const [params] = useSearchParams();
  const openChat = useWhatsApp();
  const [error, setError] = useState("");
  const [chatUrl, setChatUrl] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const get = (key) => data.get(key).trim();
    const name = get("name");
    const phone = normalizePhone(get("phone"));
    setChatUrl("");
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
    saveLead({ name, phone, offers: data.has("offers"), email: get("email"), topic: get("type"), model: get("model"), source: "contact_form", website: get("website") });

    const url = whatsappUrl(
      [`Hi Electronic Hub, I'm ${name}.`, get("type"), get("model") && `Model: ${get("model")}`, get("email") && `Email: ${get("email")}`, get("message")]
        .filter(Boolean)
        .join("\n"),
    );
    window.open(url, "_blank", "noopener");
    setChatUrl(url);
  }

  return (
    <>
      <PageHero title="Contact us" subtitle="Ask about a product, request a service or find the right appliance for your home." crumbs={[{ label: "Home", to: "/" }, { label: "Contact" }]} />
      <section className="section-y">
        <div className="wrap grid items-start gap-7 lg:grid-cols-[1.4fr_1fr]">
          <form onSubmit={handleSubmit} noValidate className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-7">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cf-name" className={labelCls}>Full name</label>
                <input id="cf-name" name="name" type="text" autoComplete="name" maxLength={80} required className={field} />
              </div>
              <div>
                <label htmlFor="cf-phone" className={labelCls}>WhatsApp number</label>
                <input id="cf-phone" name="phone" type="tel" autoComplete="tel" placeholder="0300 1234567" maxLength={24} required className={field} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="cf-email" className={labelCls}>Email (optional)</label>
                <input id="cf-email" name="email" type="email" autoComplete="email" className={field} />
              </div>
              <div>
                <label htmlFor="cf-type" className={labelCls}>I need help with</label>
                <select id="cf-type" name="type" className={field}>
                  <option>Product enquiry</option>
                  <option>Service request</option>
                  <option>Something else</option>
                </select>
              </div>
              <div>
                <label htmlFor="cf-model" className={labelCls}>Model</label>
                <select id="cf-model" name="model" defaultValue={params.get("model") || ""} className={field}>
                  <option value="">Not sure yet</option>
                  {CATEGORIES.map((c) => (
                    <optgroup key={c.slug} label={c.name}>
                      {productsIn(c.slug).map((p) => (
                        <option key={p.id} value={p.model}>{p.model}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="cf-msg" className={labelCls}>Message</label>
                <textarea id="cf-msg" name="message" rows={5} maxLength={1500} className={field} />
              </div>
              <div className="sm:col-span-2">
                <OffersCheckbox />
                <HoneypotField />
              </div>
              <div className="sm:col-span-2">
                <p role="alert" className="mb-3 text-sm font-semibold text-[#B42318] empty:hidden">{error}</p>
                <Button type="submit">Send on WhatsApp</Button>
                <p className="mt-3 text-[12.5px] text-muted">We save your details so we can follow up on your enquiry.</p>
              </div>
              <div className="sm:col-span-2" role="status">
                {chatUrl && (
                  <div className="grid justify-items-start gap-3 rounded-xl bg-brand-100 px-4 py-3 text-sm">
                    <p>Your message is ready in WhatsApp. Press send there to reach us.</p>
                    <a href={chatUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("whatsapp", "sm", "hover:text-white")}>Open WhatsApp again</a>
                  </div>
                )}
              </div>
            </div>
          </form>

          <InfoCard icon={HeadsetIcon} title="Get in touch">
            {/* TODO: add the remaining contact details */}
            <p>
              Address: <em>to be added</em>
              <br />
              Phone: <em>to be added</em>
              <br />
              WhatsApp:{" "}
              <button type="button" onClick={() => openChat("contact_page")} className="cursor-pointer font-semibold text-brand-600 underline hover:text-brand-700">{WHATSAPP_DISPLAY}</button>
              <br />
              Email: <em>to be added</em>
              <br />
              Hours: <em>to be added</em>
            </p>
          </InfoCard>
        </div>
      </section>
    </>
  );
}
