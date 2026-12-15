CREATE TABLE farm_settings (
  section text PRIMARY KEY,
  fields jsonb NOT NULL,
  revision integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE farm_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  excerpt text NOT NULL,
  body text NOT NULL,
  byline text NOT NULL,
  crop text NOT NULL DEFAULT '',
  published_on date NOT NULL,
  published boolean NOT NULL DEFAULT false,
  revision integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE enquiry_progress (
  message_id uuid PRIMARY KEY,
  status text NOT NULL CHECK (status IN ('new','in_progress','replied','archived')),
  note text NOT NULL DEFAULT '',
  revision integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE farm_photos (
  slot text PRIMARY KEY,
  description text NOT NULL,
  image bytea NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON farm_settings, farm_posts, farm_photos TO rga_app;
--> statement-breakpoint
REVOKE ALL ON enquiry_progress FROM rga_app;
--> statement-breakpoint
GRANT SELECT, UPDATE (status,note,revision,updated_at) ON enquiry_progress TO rga_app;
--> statement-breakpoint
-- Link progress without granting the migrator read access to the inbox.
CREATE FUNCTION public.sync_enquiry_progress() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $body$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.enquiry_progress(message_id,status) VALUES (NEW.id,'new');
  ELSE
    DELETE FROM public.enquiry_progress WHERE message_id = OLD.id;
  END IF;
  RETURN NULL;
END;
$body$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.sync_enquiry_progress() FROM PUBLIC;
--> statement-breakpoint
CREATE TRIGGER contact_progress AFTER INSERT OR DELETE ON public.contact_messages
FOR EACH ROW EXECUTE FUNCTION public.sync_enquiry_progress();
