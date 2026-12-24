-- Intentionally no FK to bookings, orders, shipments or inventory.
CREATE TABLE payment_tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid UNIQUE NOT NULL,
  mode text NOT NULL CHECK (mode IN ('simulator','phonepe')),
  language text NOT NULL CHECK (language IN ('hi','en')),
  grams integer NOT NULL CHECK (grams IN (500,1000)),
  price integer NOT NULL CHECK (price >= 100),
  packs integer NOT NULL CHECK (packs BETWEEN 1 AND 20),
  freight integer NOT NULL CHECK (freight BETWEEN 0 AND 100000),
  recipient text,
  state text NOT NULL DEFAULT 'ready' CHECK (state IN ('ready','pending','completed','failed')),
  attempt integer NOT NULL DEFAULT 0 CHECK (attempt BETWEEN 0 AND 3),
  merchant_order uuid UNIQUE,
  provider_order text UNIQUE,
  checkout_url text,
  checkout_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  mail_queue jsonb NOT NULL DEFAULT '[]',
  mail_sent jsonb NOT NULL DEFAULT '{}',
  mail_until timestamptz
);
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON payment_tests TO rga_app;
