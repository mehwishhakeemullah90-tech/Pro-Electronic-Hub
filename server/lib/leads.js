// Shared rules for leads (customers who fill in the WhatsApp or contact form).
// Used by the public form API (server/routes/leads.js) and the admin API (server/admin/leads.js).
import HttpError from "./httpError.js";

export const STATUSES = ["new", "contacted", "closed"];
// Where on the site the form was opened. "other" is used when a page doesn't say.
export const SOURCES = ["header", "menu", "floating", "product_page", "contact_form", "contact_page", "help_band", "footer", "other"];

const bad = (message) => {
  throw new HttpError(400, message);
};
const CONTROL = /[\u0000-\u001F\u007F]/;

// Pakistani mobile numbers only: 03XXXXXXXXX, 3XXXXXXXXX, 923XXXXXXXXX, +923XXXXXXXXX or 00923XXXXXXXXX,
// with or without spaces and dashes. Always returned as +923XXXXXXXXX, or null when it isn't one.
export function pakistaniMobile(input) {
  if (typeof input !== "string") return null;
  const raw = input.trim();
  if (!raw || raw.length > 24 || /[^\d\s()+.-]/.test(raw)) return null;
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  const m = digits.match(/^(?:92)?0?(3\d{9})$/);
  return m ? `+92${m[1]}` : null;
}

// Optional text: undefined/null/"" become null; otherwise trimmed, one line, at most max characters.
function optionalText(value, field, max) {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") bad(`${field} must be text.`);
  const v = value.trim().replace(/\s+/g, " ");
  if (!v) return null;
  if (v.length > max) bad(`${field} can be at most ${max} characters.`);
  return v;
}

// Checks one form sent by the public site. Returns clean values or throws a 400 with a clear message.
export function validateLead(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) bad("Send the form as JSON.");

  if (typeof body.name !== "string") bad("Please enter your name.");
  const name = body.name.trim().replace(/\s+/g, " ");
  if (name.length < 2) bad("Your name must be at least 2 characters.");
  if (name.length > 60) bad("Your name can be at most 60 characters.");
  if (CONTROL.test(name) || !/\p{L}/u.test(name)) bad("Please enter a real name.");

  const phone = pakistaniMobile(typeof body.phone === "string" ? body.phone : "");
  if (!phone) bad("Please enter a Pakistani mobile number, for example 0300 1234567 or +92 300 1234567.");

  const email = optionalText(body.email, "Email", 254);
  if (email && !/^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(email)) bad("Please enter a valid email address, or leave it empty.");

  if (body.offers !== undefined && typeof body.offers !== "boolean") bad("Offers must be true or false.");
  const source = body.source === undefined ? "other" : body.source;
  if (!SOURCES.includes(source)) bad("Unknown form source.");

  let page = optionalText(body.page, "Page", 300);
  if (page && !page.startsWith("/")) bad("Page must be a path on this site, such as /products.");
  if (page) page = page.split(/[?#]/)[0]; // the path only: never query strings

  const productId = optionalText(body.productId, "Product", 80);
  if (productId && !/^[a-z0-9][a-z0-9.+-]*$/i.test(productId)) bad("Unknown product.");

  return {
    name,
    phone,
    email: email ? email.toLowerCase() : null,
    wants_offers: body.offers === true,
    topic: optionalText(body.topic, "Topic", 60),
    product_id: productId,
    product_model: optionalText(body.model, "Model", 80),
    source,
    page_url: page,
  };
}
