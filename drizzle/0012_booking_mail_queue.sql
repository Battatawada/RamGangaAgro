-- Keep the stage and charges as they were when each notification was created.
-- The booking owns the queue, so removing a booking removes its pending mail.
ALTER TABLE harvest_bookings ADD COLUMN mail_queue jsonb NOT NULL DEFAULT '[]'::jsonb;
--> statement-breakpoint
UPDATE harvest_bookings SET mail_queue=jsonb_build_array(jsonb_build_object(
  'status',status,'freight',freight_paise,'tracking',tracking)) WHERE mail_pending;
--> statement-breakpoint
GRANT UPDATE (mail_queue) ON harvest_bookings TO rga_app;
