# Public site operations

The public site accepts enquiries and harvest signups. It has no online sales. Leave ACCOUNTS_ENABLED, STOREFRONT_ENABLED, CHECKOUT_ENABLED and PAYMENTS_ENABLED false. Keep ALLOW_PRODUCTION_FEATURE_FLAGS unset.

## Farm dashboard

The dashboard is optional. The public site runs with ADMIN_UI_ENABLED=false.

1. In the development Clerk instance, invite the designated operator, enrol a second factor and assign the admin role through the server-managed publicMetadata.role field. Keep sign-up invite-only.
2. Apply migration 0003 with `npm run db:migrate`, then `npm run db:grants`. On the same isolated database, apply [the aggregate view](../db/enquiry-totals.sql) and [the audited inbox function](../db/admin-inbox.sql) as an owner with permission to set the reader role. The function runs with the existing reader privileges. Never put operator credentials on the web host.
3. Set SITE_CONTENT_ENABLED=true and ADMIN_UI_ENABLED=true in development after installing the schema. Use /sign-in, then /admin. Verify that anonymous, non-admin and revoked users receive 404. Test saving a draft, publishing, returning to draft, editing an enquiry and unsubscribing a test address. Verify that a database audit failure blocks reads and writes.
4. After testing, apply the same setup in production using `npm run db:migrate:production` and `npm run db:grants:production` followed by the two owner SQL scripts. A production build also needs ALLOW_PRODUCTION_ADMIN_UI=true. To disable admin access, remove both admin flags and redeploy. Keep SITE_CONTENT_ENABLED=true so the public pages continue to use saved records. Disabling both content and admin switches restores the bundled site without deleting records.
5. Service indicators show configuration presence only. Verify the Clerk webhook, Brevo delivery and reply mailbox, Sentry error capture and analytics separately. Store operator database URLs only in the restricted operator environment.

## Editing

- **Site details** saves each section independently. Public fields override environment defaults, including when cleared. The operator directory is private. It does not grant Clerk roles, change sender credentials or send invitations.
- **Policies** accepts complete plain-text replacements. Clear the replacement to restore the built-in notice. The retention field changes the notice only. Arrange actual retention and erasure procedures separately. Wholesale quantity and GSTIN requirements update both form and server validation.
- **Photos** accepts a JPEG, PNG or WebP up to 25 MB per slot. The browser scales large photos down before sending them. The server converts it to WebP and strips metadata. Only upload approved images. Photos appear in the Our Farm gallery. The rice slot also controls the homepage rice image and the English and Hindi grain galleries. The gallery shows only the farm’s rice photographs. Upload another genuine photograph under Second grain view to add a second angle.
- **Journal** supports drafts, immediate publication, unpublishing and permanent deletion. The date is a display date, not a scheduler. Keep existing slugs to preserve shared links. Published posts appear on the journal, the homepage, related crop pages and in discovery files.
- **Enquiries** shows contact and wholesale messages in pages of twenty. Open a sender’s email link to reply in your mail app, then update status and private notes. Archive completed conversations. Erasure remains a separate operator task.
- **Waitlist** displays signup source, consent date and subscription status. Unsubscribe before deleting a record. Only the visitor signup form can record new consent.
- All writes require a fresh Clerk verification. A stale revision requires a reload. Saving a photo replaces that slot. Content is plain text and renders without HTML.

## Inbox and harvest notices

Alternatively, read messages on an authorised operator machine with `npm run messages:read:production -- --reason "Review farm enquiries"`. The command records access before it displays messages. Contact and wholesale submissions share this inbox. A Brevo confirmation to a visitor does not notify the farm. Assign someone to check the inbox and handle privacy requests.

The waitlist records consent for one harvest notice. The website does not schedule a campaign. Before sending, confirm the harvest, exclude unsubscribed addresses, test the unsubscribe link and keep a record of delivery so there is no repeat campaign.

## Before publishing

- Review the [privacy notice](../src/app/privacy/page.tsx) and [terms](../src/app/terms/page.tsx) with the farm and its legal reviewer. Confirm operator identity, retention, the privacy contact, wholesale form eligibility and the current crop status.
- Test contact in English and Hindi, wholesale, signup and unsubscribe on an isolated development branch with a controlled mail recipient. The integration test clears development rate-limit buckets. Do not point it at a shared production database.
- Verify the live sitemap and canonical links, test on a phone and confirm a backup restore and deployment rollback. Keep the journal empty until the farm supplies a genuine entry.
