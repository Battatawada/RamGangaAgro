-- rga_migrator's default privileges otherwise include table-wide UPDATE and DELETE.
REVOKE UPDATE, DELETE ON TABLE payu_checkouts FROM rga_app;
--> statement-breakpoint
GRANT UPDATE (state,delivery,booking_id,next_check,updated_at) ON payu_checkouts TO rga_app;
