-- Payment tests are isolated from live orders, stock and fulfilment.
ALTER TABLE payment_tests DROP CONSTRAINT payment_tests_mode_check,
  ADD CONSTRAINT payment_tests_mode_check CHECK (mode IN ('simulator', 'phonepe', 'payu'));
