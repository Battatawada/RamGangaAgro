-- Only replace the former house byline on published posts. Leave article text and approval state intact.
UPDATE farm_posts SET byline = 'Ram Ganga Naturals', revision = revision + 1, updated_at = now()
WHERE published AND byline = 'Ram Ganga Agro';
--> statement-breakpoint
UPDATE farm_posts SET hindi = jsonb_set(hindi, '{source,byline}', '"Ram Ganga Naturals"')
WHERE published AND byline = 'Ram Ganga Naturals' AND hindi #>> '{source,byline}' = 'Ram Ganga Agro';
--> statement-breakpoint
UPDATE farm_posts SET hindi = jsonb_set(hindi, '{approved,byline}', '"राम गंगा नैचुरल्स"')
WHERE published AND byline = 'Ram Ganga Naturals' AND hindi #>> '{approved,byline}' = 'राम गंगा एग्रो';
--> statement-breakpoint
UPDATE farm_posts SET hindi = jsonb_set(hindi, '{draft,byline}', '"राम गंगा नैचुरल्स"')
WHERE published AND byline = 'Ram Ganga Naturals' AND hindi->>'phase' = 'approved'
  AND hindi #>> '{draft,byline}' = 'राम गंगा एग्रो';
