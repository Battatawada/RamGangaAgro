-- Install after migration 0003 as the database owner with permission to
-- SET ROLE rga_messages_reader. No reader credentials go to the website.
BEGIN;
-- Backfill pre-migration messages without copying their contents.
LOCK TABLE public.contact_messages IN SHARE MODE;
INSERT INTO public.enquiry_progress(message_id,status)
SELECT id,'new' FROM public.contact_messages ON CONFLICT DO NOTHING;
GRANT CREATE ON SCHEMA public TO rga_messages_reader;
SET LOCAL ROLE rga_messages_reader;
CREATE OR REPLACE FUNCTION public.farm_inbox(actor text, page_offset integer)
RETURNS TABLE(id uuid, name text, email text, message text, created_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  IF actor IS NULL OR length(actor) NOT BETWEEN 1 AND 128 OR page_offset IS NULL OR page_offset < 0 THEN
    RAISE EXCEPTION 'Invalid inbox request';
  END IF;
  INSERT INTO public.audit_log(actor_clerk_user_id, action, target_type, note)
  VALUES (actor, 'inbox.list', 'contact_messages', jsonb_build_object('offset', page_offset));
  RETURN QUERY SELECT c.id, c.name, c.email, c.message, c.created_at
    FROM public.contact_messages c ORDER BY c.created_at DESC, c.id DESC LIMIT 21 OFFSET page_offset;
END;
$$;
REVOKE ALL ON FUNCTION public.farm_inbox(text,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.farm_inbox(text,integer) TO rga_app;
RESET ROLE;
REVOKE CREATE ON SCHEMA public FROM rga_messages_reader;
COMMIT;
