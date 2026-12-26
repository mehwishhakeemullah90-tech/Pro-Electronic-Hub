-- 001_init: catalogue tables. Mirrors src/data/products.json.

CREATE TABLE categories (
  slug         text PRIMARY KEY,
  name         text NOT NULL,
  description  text NOT NULL DEFAULT '',
  hero_product text,
  sort_order   integer NOT NULL
);

CREATE TABLE products (
  id            text PRIMARY KEY,
  wp_id         integer UNIQUE,
  category_slug text NOT NULL REFERENCES categories (slug) ON UPDATE CASCADE ON DELETE RESTRICT,
  model         text NOT NULL UNIQUE,
  name          text NOT NULL,
  series        text NOT NULL DEFAULT '',
  image         text,
  image_source  text,
  official_page text,
  review_note   text NOT NULL DEFAULT '',
  featured      boolean NOT NULL DEFAULT false,
  sort_order    integer NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX products_category_slug_idx ON products (category_slug);

-- A category's hero is one of its products. Checked at the end of each transaction,
-- because categories are inserted before their products.
ALTER TABLE categories
  ADD CONSTRAINT categories_hero_product_fkey FOREIGN KEY (hero_product)
  REFERENCES products (id) ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;

CREATE TABLE product_images (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id text NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  url        text NOT NULL,
  sort_order integer NOT NULL,
  UNIQUE (product_id, sort_order)
);

CREATE TABLE product_specs (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id text NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  label      text NOT NULL,
  value      text NOT NULL,
  sort_order integer NOT NULL,
  UNIQUE (product_id, sort_order)
);

-- The price list itself ("priceList" in products.json).
CREATE TABLE price_lists (
  effective_from date PRIMARY KEY,
  title          text NOT NULL,
  currency       char(3) NOT NULL,
  note           text NOT NULL DEFAULT ''
);

CREATE TABLE product_prices (
  product_id       text PRIMARY KEY REFERENCES products (id) ON DELETE CASCADE,
  mrp              integer NOT NULL CHECK (mrp > 0),
  ex_tax           integer NOT NULL CHECK (ex_tax >= 0),
  sales_tax        integer NOT NULL CHECK (sales_tax >= 0),
  price_list_model text,
  price_list_row   integer,
  effective_from   date NOT NULL REFERENCES price_lists (effective_from) ON UPDATE CASCADE,
  currency         char(3) NOT NULL DEFAULT 'PKR',
  source           text,
  CONSTRAINT product_prices_total_check CHECK (ex_tax + sales_tax = mrp)
);
CREATE INDEX product_prices_mrp_idx ON product_prices (mrp);

-- The home page "Featured products" ("featured" in products.json): order, card title and bullet points.
CREATE TABLE featured_products (
  product_id text PRIMARY KEY REFERENCES products (id) ON DELETE CASCADE,
  title      text,
  points     text[] NOT NULL DEFAULT '{}',
  sort_order integer NOT NULL UNIQUE
);

-- Keep products.updated_at current on every change.
CREATE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
CREATE TRIGGER products_set_updated_at BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
