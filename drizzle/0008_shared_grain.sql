-- Each crop is packed to order. Combine any existing, separately allocated packs once.
ALTER TABLE booking_availability ADD COLUMN stock_grams integer NOT NULL DEFAULT 0
  CHECK (stock_grams >= 0 AND stock_grams % 500 = 0);
--> statement-breakpoint
UPDATE booking_availability a SET stock_grams = (
  SELECT coalesce(sum(p.stock::bigint * p.grams), 0) FROM retail_packs p WHERE p.crop = a.crop
), revision = revision + 1;
--> statement-breakpoint
-- Old deployments must see no sellable packs during rollout.
UPDATE retail_packs SET stock = 0, revision = revision + 1;
--> statement-breakpoint
REVOKE UPDATE (stock) ON retail_packs FROM rga_app;
--> statement-breakpoint
GRANT UPDATE (stock_grams) ON booking_availability TO rga_app;
