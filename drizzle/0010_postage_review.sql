-- A blank flat fee still closes a pack unless the operator explicitly enables postage review.
ALTER TABLE retail_packs ADD COLUMN review_postage boolean NOT NULL DEFAULT false,
  ADD CONSTRAINT one_delivery_method CHECK (NOT review_postage OR freight_paise IS NULL);
--> statement-breakpoint
ALTER TABLE harvest_bookings DROP CONSTRAINT retail_booking_valid,
  ADD CONSTRAINT retail_booking_valid CHECK (
    status <> 'quoted' AND packs BETWEEN 1 AND 20 AND price_paise IS NOT NULL
    AND (freight_paise IS NOT NULL OR status IN ('requested','cancelled'))
    AND length(trim(address)) BETWEEN 8 AND 320
  );
--> statement-breakpoint
GRANT UPDATE (review_postage) ON retail_packs TO rga_app;
--> statement-breakpoint
GRANT UPDATE (freight_paise) ON harvest_bookings TO rga_app;
