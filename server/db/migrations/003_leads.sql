-- 003_leads: customers who fill in the WhatsApp or contact form. 001 and 002 are not changed.

-- One row per form sent. product_id has no foreign key on purpose (like price_history):
-- a re-seed of the catalogue must never delete or block leads.
CREATE TABLE leads (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 60),
  phone         text NOT NULL CHECK (phone ~ '^\+923[0-9]{9}$'),            -- always +923XXXXXXXXX
  email         text CHECK (email IS NULL OR char_length(email) <= 254),
  wants_offers  boolean NOT NULL DEFAULT false,
  topic         text CHECK (topic IS NULL OR char_length(topic) <= 60),
  product_id    text CHECK (product_id IS NULL OR char_length(product_id) <= 80),
  product_model text CHECK (product_model IS NULL OR char_length(product_model) <= 80),
  source        text NOT NULL CHECK (source IN ('header', 'menu', 'floating', 'product_page', 'contact_form', 'contact_page', 'help_band', 'footer', 'other')),
  page_url      text CHECK (page_url IS NULL OR char_length(page_url) <= 300),
  status        text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'closed')),
  admin_note    text NOT NULL DEFAULT '' CHECK (char_length(admin_note) <= 2000),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX leads_created_at_idx ON leads (created_at DESC);
CREATE INDEX leads_status_idx ON leads (status, created_at DESC);

CREATE TRIGGER leads_set_updated_at BEFORE UPDATE ON leads
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Spam limit for the public form: how many forms one visitor sent in the current 10-minute window.
-- key is a keyed hash (HMAC) of the visitor's IP address, never the address itself,
-- and rows older than the window are deleted on every new form, so nothing is kept long-term.
CREATE TABLE lead_rate_limits (
  key          text PRIMARY KEY,
  count        integer NOT NULL DEFAULT 0,
  window_start timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX lead_rate_limits_window_idx ON lead_rate_limits (window_start);
