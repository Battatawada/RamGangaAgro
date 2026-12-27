-- A checkout order has a delivery snapshot. Standalone gateway probes keep NULL.
-- Store it on the payment row so cleanup also removes the delivery details.
ALTER TABLE payment_tests
  ADD COLUMN delivery jsonb,
  ADD CONSTRAINT payment_tests_delivery_check CHECK (
    delivery IS NULL OR (
      mode = 'payu' AND recipient IS NOT NULL AND jsonb_typeof(delivery) = 'object'
      AND delivery ?& ARRAY['name','phone','address','pin']
    )
  ),
  DROP CONSTRAINT payment_tests_freight_check,
  ADD CONSTRAINT payment_tests_freight_check CHECK (freight BETWEEN 0 AND 300000);
--> statement-breakpoint
CREATE INDEX payment_tests_customer ON payment_tests (recipient, created_at DESC)
  WHERE delivery IS NOT NULL;
