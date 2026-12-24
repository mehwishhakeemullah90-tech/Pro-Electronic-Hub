// The shop's WhatsApp number.
export const WHATSAPP_NUMBER = "923331757277"; // international format, digits only
export const WHATSAPP_DISPLAY = "0333 1757277";

// Paste the Google Apps Script "Web app" URL here (it ends in /exec).
// Setup steps: docs/whatsapp/SETUP.md. While this is empty, customer numbers are NOT saved.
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

// Saves the customer to the Google Sheet. Never blocks or breaks the WhatsApp chat.
export async function saveLead({ name, phone, offers, email = "", topic = "", model = "", source }) {
  if (!LEADS_URL) {
    console.warn("Customer number not saved: LEADS_URL is empty in src/lib/whatsapp.js");
    return;
  }
  try {
    const res = await fetch(LEADS_URL, {
      method: "POST",
      keepalive: true, // finish sending even when the phone switches to the WhatsApp app
      // A plain-text body avoids a CORS preflight, which Apps Script cannot answer.
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ name, phone, offers, email, topic, model, source }),
    });
    const result = await res.json();
    if (!result.ok) throw new Error(result.error);
  } catch (err) {
    console.error("Could not save the customer number", err);
  }
}
