-- Display the confirmed rice prices only. Stock and freight stay unset.
UPDATE retail_packs SET price_paise=CASE grams WHEN 500 THEN 25000 ELSE 40000 END,
  revision=revision+1 WHERE crop='raktshali-rice' AND price_paise IS NULL AND stock=0;
--> statement-breakpoint
ALTER TABLE harvest_bookings ADD CONSTRAINT retail_booking_valid CHECK (
  status <> 'quoted' AND packs BETWEEN 1 AND 20 AND price_paise IS NOT NULL
  AND freight_paise IS NOT NULL AND length(trim(address)) BETWEEN 8 AND 320
);
