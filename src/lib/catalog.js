// All product data lives in src/data/products.json.
// These helpers are the only place the rest of the app reads it from.
import data from "../data/products.json";

export const CATEGORIES = data.categories;
export const PRODUCTS = data.products;
export const FEATURED = data.featured;
export const PENDING = "Pending Haier confirmation";
export const COMPARE_MAX = 3;

export const getProduct = (id) => PRODUCTS.find((p) => p.id === id);
export const getCategory = (slug) => CATEGORIES.find((c) => c.slug === slug);
export const productsIn = (slug) => PRODUCTS.filter((p) => p.category === slug);

// Images are in /public/images/products – run `npm run images` to download them.
// Official photos copied into /public/Haier-Photos are listed per product in "gallery".
// encodeURI handles the spaces in folder names such as "Air Conditioners".
export const galleryUrls = (p) => (p?.gallery?.length ? p.gallery.map((src) => encodeURI(src)) : []);

export const imageUrl = (p) => (p && p.image ? `/${p.image}` : galleryUrls(p)[0] ?? null);

// Photos for the product page: the gallery if there is one, otherwise the single image.
export const productPhotos = (p) => {
  const gallery = galleryUrls(p);
  if (gallery.length) return gallery;
  const single = imageUrl(p);
  return single ? [single] : [];
};

// How many official photos the product has, and the one shown when a card is hovered.
export const photoCount = (p) => productPhotos(p).length;
export const hoverPhotoUrl = (p) => galleryUrls(p)[1] ?? null;

// 3–4 short feature chips for a product card, copied word-for-word from fragments of its
// own "specs" values (never invented). Anything marked pending is skipped.
const CHIP_SKIP = new Set(["Dimensions", "Weight", "Voltage", "Refrigerant", "Climate class", "Power input", "Power supply", "Warranty"]);
const CHIP_ORDER = ["Type", "Cooling", "Capacity", "Compressor", "Motor", "Spin speed", "Overview", "Feature", "Colour", "Temperature", "Airflow", "Design", "Programmes", "Speakers"];
const CHIP_MAX_LENGTH = 26;

function specFragments(value) {
  return String(value)
    .replace(/\s*\([^)]*\)\s*/g, ";") // bracketed detail, e.g. "(fridge 102, freezer 54)", becomes a break
    .split(/,\s+|;\s*|:\s+|\s+\/\s+/) // ", " keeps numbers like "13,500" whole
    .map((s) => s.trim())
    .filter((s) => s && !/pending/i.test(s) && s.length <= CHIP_MAX_LENGTH);
}

export function keyFeatures(p, max = 4) {
  const rank = (label) => (CHIP_ORDER.includes(label) ? CHIP_ORDER.indexOf(label) : CHIP_ORDER.length);
  const rows = (p?.specs ?? [])
    .filter(([label, value]) => !CHIP_SKIP.has(label) && String(value).trim().toLowerCase() !== PENDING.toLowerCase())
    .map(([label, value], i) => ({ label, i, parts: specFragments(value) }))
    .sort((a, b) => rank(a.label) - rank(b.label) || a.i - b.i);

  const chips = [];
  const take = (text) => {
    const key = text.toLowerCase();
    // skip repeats such as "Inverter" after "Digital Inverter"
    if (chips.length >= max || chips.some((c) => c.toLowerCase().includes(key) || key.includes(c.toLowerCase()))) return;
    chips.push(text.charAt(0).toUpperCase() + text.slice(1));
  };
  rows.forEach((r) => r.parts[0] && take(r.parts[0])); // one per spec row first …
  rows.forEach((r) => r.parts.slice(1).forEach(take)); // … then fill from the rest
  return chips;
}

// Search every word of the query across model, name, series and category.
export function matchesQuery(p, query) {
  const term = (query || "").trim().toLowerCase();
  if (!term) return true;
  const hay = `${p.model} ${p.name} ${p.series} ${getCategory(p.category)?.name ?? ""}`.toLowerCase();
  return term.split(/\s+/).every((w) => hay.includes(w));
}
