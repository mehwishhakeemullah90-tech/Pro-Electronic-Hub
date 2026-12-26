// Turns database rows back into the exact shape of src/data/products.json,
// with the same field names and field order, so the frontend can switch from the file to the API unchanged.

// "price" exactly as in products.json; null means the product has no price row.
function mapPrice(row) {
  if (row.mrp === null) return null;
  return {
    mrp: row.mrp,
    exTax: row.ex_tax,
    salesTax: row.sales_tax,
    priceListModel: row.price_list_model,
    priceListRow: row.price_list_row,
  };
}

// row: a products row joined with its product_prices columns.
// gallery: that product's image URLs in order. specs: its [label, value] pairs in order.
export function mapProduct(row, gallery = [], specs = []) {
  const product = {
    id: row.id,
    wpId: row.wp_id,
    category: row.category_slug,
    model: row.model,
    name: row.name,
    series: row.series,
  };
  const price = mapPrice(row);
  if (price) product.price = price;
  product.image = row.image;
  // A product without photos has no "gallery" key at all in products.json, so leave it out here too.
  if (gallery.length) product.gallery = gallery;
  product.imageSource = row.image_source;
  product.officialPage = row.official_page;
  product.specs = specs;
  product.reviewNote = row.review_note;
  return product;
}

export const mapCategory = (row) => ({
  slug: row.slug,
  name: row.name,
  description: row.description,
  heroProduct: row.hero_product,
});

export const mapFeatured = (row) => ({ id: row.product_id, title: row.title, points: row.points });

// effective_from must be selected as text ("2026-12-01"), so no time zone can shift the date.
export const mapPriceList = (row) => ({
  title: row.title,
  effectiveFrom: row.effective_from,
  currency: row.currency.trim(),
  note: row.note,
});
