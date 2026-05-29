-- Admins
CREATE TABLE IF NOT EXISTS admins (
  id           SERIAL PRIMARY KEY,
  email        VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name         VARCHAR(255) NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Buyers
CREATE TABLE IF NOT EXISTS buyers (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(255) UNIQUE NOT NULL,
  active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Sessions
CREATE TABLE IF NOT EXISTS sessions (
  id           SERIAL PRIMARY KEY,
  title        VARCHAR(255) NOT NULL,
  date         DATE NOT NULL,
  status       VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  close_reason TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Orders
CREATE TABLE IF NOT EXISTS orders (
  id               SERIAL PRIMARY KEY,
  session_id       INT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  buyer_id         INT NOT NULL REFERENCES buyers(id) ON DELETE RESTRICT,
  payment_amount   NUMERIC(12,2) NOT NULL DEFAULT 0,
  change_returned  BOOLEAN NOT NULL DEFAULT FALSE,
  status           VARCHAR(30) NOT NULL DEFAULT 'ordered'
                   CHECK (status IN ('ordered','bought','on_delivery','arrived','distributed')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Order Items
CREATE TABLE IF NOT EXISTS order_items (
  id        SERIAL PRIMARY KEY,
  order_id  INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_name VARCHAR(255) NOT NULL,
  variants  TEXT[] NOT NULL DEFAULT '{}',
  notes     TEXT NOT NULL DEFAULT '',
  quantity  INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  price     NUMERIC(12,2) NOT NULL DEFAULT 0,
  category  VARCHAR(20) NOT NULL DEFAULT 'food' CHECK (category IN ('food','drink'))
);

-- History Log (append-only, enforced by trigger)
CREATE TABLE IF NOT EXISTS history_log (
  id                     SERIAL PRIMARY KEY,
  session_id             INT NOT NULL,
  buyer_id               INT NOT NULL,
  buyer_name_snapshot    VARCHAR(255) NOT NULL,
  session_title_snapshot VARCHAR(255) NOT NULL,
  items_snapshot         JSONB NOT NULL,
  payment_amount         NUMERIC(12,2) NOT NULL DEFAULT 0,
  change_returned        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevent UPDATE/DELETE on history_log
CREATE OR REPLACE FUNCTION prevent_history_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'history_log is append-only';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS no_update_history ON history_log;
CREATE TRIGGER no_update_history
  BEFORE UPDATE OR DELETE ON history_log
  FOR EACH ROW EXECUTE FUNCTION prevent_history_mutation();

-- Menu Suggestions
CREATE TABLE IF NOT EXISTS menu_suggestions (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(255) UNIQUE NOT NULL,
  use_count   INT NOT NULL DEFAULT 0,
  last_used_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_orders_session ON orders(session_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_history_session ON history_log(session_id);
CREATE INDEX IF NOT EXISTS idx_menu_suggestions_name ON menu_suggestions(name);
