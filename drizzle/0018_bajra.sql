-- Preserve existing rice/wheat orders. Each grain has a single balance in grams.
ALTER TABLE booking_availability DROP CONSTRAINT booking_availability_crop_check,
  ADD CONSTRAINT booking_availability_crop_check CHECK (crop IN ('raktshali-rice','wheat','bajra'));
--> statement-breakpoint
ALTER TABLE harvest_bookings DROP CONSTRAINT harvest_bookings_crop_check,
  ADD CONSTRAINT harvest_bookings_crop_check CHECK (crop IN ('raktshali-rice','wheat','bajra'));
--> statement-breakpoint
-- Previous checkout versions only supported rice. Keep them readable during rollout.
ALTER TABLE payment_tests ADD COLUMN crop text NOT NULL DEFAULT 'raktshali-rice'
  CHECK (crop IN ('raktshali-rice','bajra'));
--> statement-breakpoint
ALTER TABLE payu_checkouts ADD COLUMN crop text NOT NULL DEFAULT 'raktshali-rice'
  CHECK (crop IN ('raktshali-rice','bajra'));
--> statement-breakpoint
INSERT INTO booking_availability (crop,accepting,stock_grams) VALUES ('bajra',true,100000);
--> statement-breakpoint
INSERT INTO retail_packs (crop,grams,price_paise,review_postage)
  VALUES ('bajra',500,3500,true),('bajra',1000,7000,true);
