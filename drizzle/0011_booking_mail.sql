-- Only new requests and actual stage changes start a delivery.
ALTER TABLE harvest_bookings
  ADD COLUMN mail_pending boolean NOT NULL DEFAULT false,
  ADD COLUMN mail_sent jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN mail_until timestamptz;
--> statement-breakpoint
GRANT UPDATE (mail_pending, mail_sent, mail_until) ON harvest_bookings TO rga_app;
