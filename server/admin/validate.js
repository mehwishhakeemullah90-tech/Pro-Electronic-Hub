// Small input checks for the admin API. Each returns the clean value or throws a 400 with a clear message.
import HttpError from "../lib/httpError.js";

const fail = (message) => {
  throw new HttpError(400, message);
};

export const MAX_PRICE = 100_000_000;

export function text(value, field, { min = 0, max }) {
  if (typeof value !== "string") fail(`${field} must be text.`);
  const v = value.trim();
  if (v.length < min) fail(min === 1 ? `${field} cannot be empty.` : `${field} must be at least ${min} characters.`);
  if (v.length > max) fail(`${field} can be at most ${max} characters.`);
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(v)) fail(`${field} contains invalid characters.`);
  return v;
}

export function boolean(value, field) {
  if (typeof value !== "boolean") fail(`${field} must be true or false.`);
  return value;
}

// Prices: whole numbers above zero only. Nothing is ever rounded.
export function price(value, field) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0 || value > MAX_PRICE) {
    fail(`${field} must be a whole number above 0.`);
  }
  return value;
}

// "YYYY-MM-DD" and a real calendar date.
export function isoDate(value, field) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail(`${field} must be a date like 2026-12-01.`);
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) fail(`${field} is not a real date.`);
  const year = d.getUTCFullYear();
  if (year < 2000 || year > 2100) fail(`${field} must be between 2000 and 2100.`);
  return value;
}

export function specs(value) {
  if (!Array.isArray(value)) fail("Specifications must be a list.");
  if (value.length > 60) fail("A product can have at most 60 specification rows.");
  return value.map((row, i) => {
    if (!Array.isArray(row) || row.length !== 2) fail(`Specification row ${i + 1} must have a label and a value.`);
    return [text(row[0], `Specification ${i + 1} label`, { min: 1, max: 80 }), text(row[1], `Specification ${i + 1} value`, { min: 1, max: 1000 })];
  });
}

// The gallery can only be reordered: the same photos, each exactly once.
export function galleryOrder(value, current) {
  if (!Array.isArray(value) || value.some((u) => typeof u !== "string")) fail("Gallery must be a list of photo addresses.");
  const same = value.length === current.length && new Set(value).size === value.length && value.every((u) => current.includes(u));
  if (!same) fail("The gallery can only be reordered: photos cannot be added or removed here.");
  return value;
}

// The main photo must be one this product already has. No outside addresses.
export function mainImage(value, { currentImage, gallery }) {
  if (value === null) return null;
  if (typeof value !== "string") fail("Main photo must be one of the product's photos.");
  const allowed = new Set([currentImage, ...gallery.map((u) => u.replace(/^\//, ""))].filter(Boolean));
  const v = value.replace(/^\//, "");
  if (!allowed.has(v)) fail("Main photo must be one of the product's photos.");
  return v;
}
