-- Requests stay separate from paid orders and from wholesale correspondence.
CREATE TABLE harvest_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_key uuid UNIQUE NOT NULL,
  reference text UNIQUE NOT NULL DEFAULT upper(left(replace(gen_random_uuid()::text,'-',''),16)),
  crop text NOT NULL CHECK (crop IN ('raktshali-rice','wheat')),
  kg integer NOT NULL CHECK (kg BETWEEN 1 AND 999),
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL DEFAULT '',
  pin text NOT NULL CHECK (pin ~ '^[1-9][0-9]{5}$'),
  language text NOT NULL CHECK (language IN ('en','hi')),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','quoted','confirmed','packed','dispatched','delivered','cancelled')),
  price_paise integer CHECK (price_paise > 0),
  freight_paise integer CHECK (freight_paise >= 0),
  tracking text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  revision integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (status IN ('requested','cancelled') OR (price_paise IS NOT NULL AND freight_paise IS NOT NULL))
);
--> statement-breakpoint
CREATE INDEX harvest_bookings_created ON harvest_bookings (created_at DESC, id);
--> statement-breakpoint
GRANT SELECT, INSERT, DELETE, UPDATE (status,price_paise,freight_paise,tracking,note,revision,updated_at) ON harvest_bookings TO rga_app;
--> statement-breakpoint
GRANT SELECT (id,email), DELETE ON harvest_bookings TO rga_privacy;
--> statement-breakpoint
CREATE TABLE booking_availability (
  crop text PRIMARY KEY CHECK (crop IN ('raktshali-rice','wheat')),
  accepting boolean NOT NULL,
  revision integer NOT NULL DEFAULT 1
);
--> statement-breakpoint
INSERT INTO booking_availability(crop,accepting) VALUES ('raktshali-rice',true),('wheat',false);
--> statement-breakpoint
GRANT SELECT, UPDATE (accepting,revision) ON booking_availability TO rga_app;
