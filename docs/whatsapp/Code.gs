// Saves website customers to this Google Sheet, one row per phone number.
// Setup steps: SETUP.md
const SHEET_NAME = "Customers";
const HEADERS = ["First contact", "Last contact", "Name", "WhatsApp number", "Offers", "Email", "Topic", "Model", "Page", "Times contacted"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);
    const phone = String(d.phone || "");
    const name = String(d.name || "").trim();
    if (!/^[1-9]\d{7,14}$/.test(phone) || !name) return reply({ ok: false, error: "Invalid name or phone" });

    lock.waitLock(20000);
    const sheet = getSheet();
    const now = new Date();
    const last = sheet.getLastRow();
    const phones = last > 1 ? sheet.getRange(2, 4, last - 1, 1).getValues() : [];
    const index = phones.findIndex((r) => String(r[0]).replace(/\D/g, "") === phone);
    const row = index === -1 ? last + 1 : index + 2;
    const old = index === -1 ? null : sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0];

    // "Yes" and "STOP" are kept. Type STOP yourself when a customer opts out.
    const oldOffers = old ? String(old[4]).trim() : "";
    const offers = /^(yes|stop)$/i.test(oldOffers) ? oldOffers : d.offers === true ? "Yes" : "No";
    const keep = (value, i) => text(value || (old ? old[i] : ""));

    sheet.getRange(row, 1, 1, HEADERS.length).setValues([[
      old ? old[0] : now, now, text(name), text(phone), offers,
      keep(d.email, 5), keep(d.topic, 6), keep(d.model, 7), keep(d.source, 8),
      old ? Number(old[9]) + 1 : 1,
    ]]);
    SpreadsheetApp.flush();
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function getSheet() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// The leading ' makes Sheets store plain text, so nobody can submit a formula.
function text(value) {
  const s = String(value).slice(0, 200);
  return s ? "'" + s : "";
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
