// The shop's WhatsApp number.
export const WHATSAPP_NUMBER = "923331757277"; // international format, digits only
export const WHATSAPP_DISPLAY = "0333 1757277";

// Optional backup copy in a Google Sheet: paste the Google Apps Script "Web app" URL here (it ends in /exec).
// Setup steps: docs/whatsapp/SETUP.md. Leads are always saved in the database (admin → Leads) either way.
export const LEADS_URL = "";

export const whatsappUrl = (text) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

// "0300 1234567", "+92 300 1234567", "0092…" and "3001234567" all become "923001234567".
// Numbers from other countries must start with + or 00. Returns null if the number is not valid.
export function normalizePhone(input) {
  const raw = String(input).trim();
  if (/[^\d\s()+.-]/.test(raw)) return null;
  let digits = raw.replace(/\D/g, "");
  let international = raw.startsWith("+");
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
    international = true;
  }
  const pk = digits.match(/^(?:92)?0?(3\d{9})$/);
  if (pk && (!international || digits.startsWith("92"))) return `92${pk[1]}`;
  if (international && !digits.startsWith("92") && /^[1-9]\d{7,14}$/.test(digits)) return digits;
  return null;
}

// Saves the customer: always to the database (POST /api/leads, shown in admin → Leads), and also to the
// Google Sheet when LEADS_URL is set. Never throws and never blocks or breaks the WhatsApp chat.
// source: where the form was opened (header, menu, floating, product_page, contact_form, contact_page, help_band, footer).
// website: the hidden spam-trap field, empty for real people.
export function saveLead({ name, phone, offers, email = "", topic = "", model = "", productId = "", source = "other", website = "" }) {
  const page = window.location.pathname;
  return Promise.all([saveToDatabase({ name, phone, offers, email, topic, model, productId, source, page, website }), saveToSheet({ name, phone, offers, email, topic, model, source: page })]);
}

async function saveToDatabase(lead) {
  try {
    const res = await fetch("/api/leads", {
      method: "POST",
      keepalive: true, // finish sending even when the phone switches to the WhatsApp app
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lead),
    });
    if (!res.ok) console.warn(`Customer details not saved (error ${res.status}).`); // the reason, never the details
  } catch {
    console.warn("Customer details not saved: the server could not be reached.");
  }
}

async function saveToSheet({ name, phone, offers, email, topic, model, source }) {
  if (!LEADS_URL) return; // the Google Sheet backup is not set up
  try {
    const res = await fetch(LEADS_URL, {
      method: "POST",
      keepalive: true,
      // A plain-text body avoids a CORS preflight, which Apps Script cannot answer.
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ name, phone, offers, email, topic, model, source }),
    });
    const result = await res.json();
    if (!result.ok) throw new Error(result.error);
  } catch {
    console.warn("Customer details not saved to the Google Sheet backup.");
  }
}
