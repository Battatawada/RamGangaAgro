-- Optional dashboard view. Run as the database owner with read access.
-- Keep the site's write-only permissions on contact_messages intact.
BEGIN;
CREATE OR REPLACE VIEW public.enquiry_totals WITH (security_barrier = true) AS
SELECT count(*)::integer AS total,
       (count(*) FILTER (WHERE created_at >= now() - interval '7 days'))::integer AS recent
FROM public.contact_messages;
REVOKE ALL ON public.enquiry_totals FROM PUBLIC, rga_app;
GRANT SELECT ON public.enquiry_totals TO rga_app;
COMMIT;
