-- Household bookings use individual fixed-price packs. Trade remains in the wholesale inbox.
ALTER TABLE harvest_bookings RENAME COLUMN kg TO packs;
--> statement-breakpoint
ALTER TABLE harvest_bookings ADD COLUMN grams integer NOT NULL DEFAULT 1000 CHECK (grams IN (500,1000)),
  ADD COLUMN address text NOT NULL DEFAULT '';
--> statement-breakpoint
CREATE TABLE retail_packs (
  crop text NOT NULL REFERENCES booking_availability(crop),
  grams integer NOT NULL CHECK (grams IN (500,1000)),
  price_paise integer CHECK (price_paise > 0),
  freight_paise integer CHECK (freight_paise >= 0),
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  revision integer NOT NULL DEFAULT 1,
  PRIMARY KEY(crop,grams)
);
--> statement-breakpoint
INSERT INTO retail_packs(crop,grams) VALUES ('wheat',500),('wheat',1000),('raktshali-rice',500),('raktshali-rice',1000);
--> statement-breakpoint
UPDATE booking_availability SET accepting=true WHERE crop='wheat';
--> statement-breakpoint
GRANT SELECT,UPDATE (price_paise,freight_paise,stock,revision) ON retail_packs TO rga_app;
--> statement-breakpoint
REVOKE UPDATE (price_paise,freight_paise) ON harvest_bookings FROM rga_app;
