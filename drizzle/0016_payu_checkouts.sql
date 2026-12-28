-- A payment attempt only becomes a fulfilment record after PayU confirms the full amount.
CREATE TABLE payu_checkouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_key uuid UNIQUE NOT NULL,
  merchant text NOT NULL CHECK (merchant ~ '^[0-9]+$'),
  state text NOT NULL DEFAULT 'starting' CHECK (state IN ('starting','pending','paid','expired')),
  language text NOT NULL CHECK (language IN ('hi','en')),
  grams integer NOT NULL CHECK (grams IN (500,1000)),
  packs integer NOT NULL CHECK (packs BETWEEN 1 AND 20),
  price integer NOT NULL CHECK (price > 0),
  freight integer NOT NULL CHECK (freight >= 0),
  delivery jsonb,
  booking_id uuid UNIQUE REFERENCES harvest_bookings(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  next_check timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((state='paid') = (booking_id IS NOT NULL)),
  CHECK ((state IN ('starting','pending')) = (delivery IS NOT NULL))
);
--> statement-breakpoint
CREATE INDEX payu_due ON payu_checkouts(next_check) WHERE state IN ('starting','pending');
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE (state,delivery,booking_id,next_check,updated_at) ON payu_checkouts TO rga_app;
--> statement-breakpoint
ALTER TABLE harvest_bookings ADD COLUMN payu_invoice text UNIQUE;
