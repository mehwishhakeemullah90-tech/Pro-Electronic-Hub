import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import Button from "../components/Button";
import { HeadsetIcon } from "../components/Icons";
import InfoCard from "../components/InfoCard";
import PageHero from "../components/PageHero";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { CATEGORIES, productsIn } from "../lib/catalog";

const field =
  "w-full rounded-xl border border-line bg-brand-50 px-3.5 py-3 text-[15px] text-ink outline-none transition focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-400/15";
const labelCls = "mb-1.5 block text-[13.5px] font-semibold text-brand-900";

export default function Contact() {
  useDocumentTitle("Contact us");
  const [params] = useSearchParams();
  const [sent, setSent] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    // TODO: connect to a form service (e.g. Formspree or Web3Forms) or your email/WhatsApp before launch.
    setSent(true);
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
                <input id="cf-name" name="name" type="text" autoComplete="name" required className={field} />
              </div>
              <div>
                <label htmlFor="cf-phone" className={labelCls}>Phone</label>
                <input id="cf-phone" name="phone" type="tel" autoComplete="tel" className={field} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="cf-email" className={labelCls}>Email</label>
                <input id="cf-email" name="email" type="email" autoComplete="email" className={field} />
              </div>
              <div>
                <label htmlFor="cf-type" className={labelCls}>I need help with</label>
                <select id="cf-type" name="type" className={field}>
                  <option>Product enquiry</option>
                  <option>Service request</option>
                  <option>Finding a dealer</option>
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
                <textarea id="cf-msg" name="message" rows={5} className={field} />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit">Send message</Button>
              </div>
              <div className="sm:col-span-2" role="status">
                {sent && <p className="rounded-xl bg-[#FFF4E0] px-4 py-3 text-sm text-[#7A4A00]">This form is not connected yet. Add your form service or contact details before going live.</p>}
              </div>
            </div>
          </form>

          <InfoCard icon={HeadsetIcon} title="Get in touch">
            {/* TODO: add real contact details */}
            <p>
              Address: <em>to be added</em>
              <br />
              Phone: <em>to be added</em>
              <br />
              WhatsApp: <em>to be added</em>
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
