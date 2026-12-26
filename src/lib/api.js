// The only place the website talks to the API.
// loadCatalog() fetches categories, products, featured and the price list from /api.
// If the API fails, answers with something unexpected or takes longer than 4 seconds,
// it uses the built-in copy in src/data/products.json instead, so pages are never empty.

const TIMEOUT_MS = 4000;

async function getJson(path, signal) {
  const res = await fetch(path, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`${path} answered ${res.status}`);
  // Without an API (e.g. another host), /api/... can come back as the HTML page instead of JSON.
  if (!res.headers.get("content-type")?.includes("application/json")) throw new Error(`${path} did not return JSON`);
  return res.json();
}

// One product by id, e.g. fetchProduct("hr-66b"). Returns null if it does not exist.
export async function fetchProduct(id, { signal } = {}) {
  try {
    return await getJson(`/api/products/${encodeURIComponent(id)}`, signal);
  } catch (err) {
    if (/answered 404/.test(err.message)) return null;
    throw err;
  }
}

const looksValid = ({ categories, products, featured, priceList }) =>
  Array.isArray(categories) && categories.length > 0 &&
  Array.isArray(products) && products.length > 0 && products.every((p) => p && typeof p.id === "string") &&
  Array.isArray(featured) &&
  priceList !== null && typeof priceList === "object";

async function fromApi() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error(`no answer within ${TIMEOUT_MS / 1000} s`)), TIMEOUT_MS);
  try {
    const [categories, products, featured, priceList] = await Promise.all(
      ["/api/categories", "/api/products", "/api/featured", "/api/price-list"].map((path) => getJson(path, controller.signal)),
    );
    const data = { categories, products, featured, priceList };
    if (!looksValid(data)) throw new Error("the API answer was incomplete");
    return data;
  } finally {
    clearTimeout(timer);
    controller.abort(); // stop any request still running
  }
}

// Resolves to { data, source: "api" | "fallback" }. Only fails if even the built-in copy can't load.
export async function loadCatalog() {
  try {
    return { data: await fromApi(), source: "api" };
  } catch (err) {
    console.warn(`Product API unavailable (${err?.message ?? err}). Using the built-in product list.`);
    const { default: data } = await import("../data/products.json");
    return { data, source: "fallback" };
  }
}
