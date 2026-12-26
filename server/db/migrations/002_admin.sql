-- 002_admin: tables for the admin panel. 001 is not changed.

-- Each product's price can now have its own effective date (set in the admin panel or a CSV import),
-- so it no longer has to match a row in price_lists. price_lists still holds the site-wide list.
-- The CHECK ex_tax + sales_tax = mrp from 001 stays.
ALTER TABLE product_prices DROP CONSTRAINT IF EXISTS product_prices_effective_from_fkey;

-- Every price change. No foreign key to products on purpose: history is a permanent record
-- and must survive a re-seed of the catalogue.
CREATE TABLE price_history (
  id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id         text NOT NULL,
  old_mrp            integer,
  new_mrp            integer NOT NULL CHECK (new_mrp > 0),
  old_ex_tax         integer,
  new_ex_tax         integer NOT NULL CHECK (new_ex_tax >= 0),
  old_sales_tax      integer,
  new_sales_tax      integer NOT NULL CHECK (new_sales_tax >= 0),
  old_effective_from date,
  new_effective_from date,
  source             text NOT NULL DEFAULT 'admin' CHECK (source IN ('admin', 'import')),
  note               text NOT NULL DEFAULT '',
  changed_at         timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT price_history_new_total_check CHECK (new_ex_tax + new_sales_tax = new_mrp)
);
CREATE INDEX price_history_product_idx ON price_history (product_id, changed_at DESC);
CREATE INDEX price_history_changed_at_idx ON price_history (changed_at DESC);

-- Every admin action that changes data.
CREATE TABLE admin_audit_log (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  action     text NOT NULL,
  product_id text,
  details    jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_audit_log_created_at_idx ON admin_audit_log (created_at DESC);
CREATE INDEX admin_audit_log_product_idx ON admin_audit_log (product_id, created_at DESC);

-- Signed-in admin sessions, so logging out really ends a session.
-- Only a SHA-256 hash of the session token is stored, never the token itself.
CREATE TABLE admin_sessions (
  token_hash text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX admin_sessions_expires_at_idx ON admin_sessions (expires_at);

-- Failed login counter for the lockout. Kept in the database because serverless
-- instances share no memory.
CREATE TABLE admin_login_attempts (
  key          text PRIMARY KEY,
  failures     integer NOT NULL DEFAULT 0,
  window_start timestamptz NOT NULL DEFAULT now(),
  locked_until timestamptz
);
