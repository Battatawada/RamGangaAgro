# Ram Ganga Naturals booking workflow

## What visitors see

Households use [Bookings](https://rgagro.me/book) or [बुकिंग](https://rgagro.me/hi/book). The real rice photographs show the grain. The wheat section shows the fields until we have a wheat photograph. We use the variety, farm location and farming method to describe the crop. Publish milling details, harvest date, cooking notes and pack photographs only after checking the actual lot.

Rice starts at ₹250 for 500 g and ₹400 for 1 kg. Two 500 g packs cost ₹500. A 1 kg pack costs ₹100 less for the same weight. Wheat has no retail rate yet. The private loose-grain reference in Shop preview is separate.

## Opening a pack

1. Check the lot, milling, packaging, net weight, applicable labels, business details, serviceable locations, delivery charges and returns process before accepting requests. Decide how confirmed orders will be settled offline. No payment gateway runs on this site.
2. In [Admin → Bookings](https://rgagro.me/admin/bookings), pause the crop while preparing stock. Enter the total weight available to households once, in 0.5 kg steps. Exclude grain set aside for wholesale. Set a price per pack and choose either India Post estimates with the flat charge blank or a flat charge with estimates off. Zero means free delivery.
3. The pack counts are alternatives. With 50 kg you can pack 100 half-kilo bags, 50 one-kilo bags, or a mix. Confirming three half-kilo bags leaves 48.5 kg, enough for up to 48 one-kilo bags. Check both languages before opening the crop. A missing price, no delivery method, paused crop or insufficient weight blocks requests.
4. For each request, the customer chooses one grain and one size, selects 1–20 packs subject to stock, enters a name, Indian mobile number, email and delivery address, checks the total, agrees to the terms and submits. The delivery charge applies once. PIN validation checks the format only. Confirm serviceability manually.

## Daily fulfilment

For India Post requests, the website estimates one parcel with up to 500 g of packaging. It uses the [India Post Parcel retail bands](https://www.indiapost.gov.in/mail%26Parcel/mailproducts/domesticservices/indiapostparcel) effective 1 August 2026 before GST. Review src/content/bookings.ts when India Post changes rates.

Weigh and measure the sealed parcel. [Check postage](https://www.indiapost.gov.in/calculate-postage) from 325217 to the buyer’s PIN. Verify service at your counter. Enter actual delivery including tax in Manage booking, share the total with the buyer and confirm only with their agreement. Tracking then displays the agreed total.

- **Requested**. A customer receives a reference on screen. They can [check progress](https://rgagro.me/book?track=1) with that reference and their email. No stock is reserved at this point. Check the queue daily even when mail works.
- **Confirmed**. Verify the address, route, stock, packing, dispatch date and total with the customer. Record agreement before saving. The system deducts the packs when confirmation succeeds. It refuses a confirmation if another booking consumed the stock first.
- **Packed**. Check the lot and packet count. Record lot, packing date and operator in private notes. Keep payment credentials out of notes.
- **Dispatched**. Add the courier and tracking number. The customer can see this field on the tracking page after dispatch. Include only public shipment information. The dispatch email includes this field.
- **Delivered**. Check delivery with the carrier or customer, record exceptions and close the booking. Retain the records needed to handle returns and accounts.
- **Cancelled**. For a verified cancellation before dispatch, cancel the request. Previously confirmed or packed stock returns to inventory. If those packs are damaged, adjust inventory before reopening. After dispatch, handle a delivery problem or return manually and document it.

Use the crop pause control during shortages. Existing references remain usable. Only completed or cancelled records can be removed from the dashboard. Permanent deletion also removes customer tracking.

## Trade and institutional enquiries

Route shops, distributors, mills and institutional kitchens to [Wholesale](https://rgagro.me/wholesale). GSTIN is optional under the current policy. A small trial enquiry is welcome. Review quantity, destination, sample request, packing and schedule in [Enquiries](https://rgagro.me/admin/enquiries). Set In progress, assign an owner in the notes, confirm availability and send a written quote with its validity, freight, taxes, dispatch window and payment terms. Mark Replied, then archive when closed. Keep bulk pricing separate from retail.

## Booking mail

The Windows task Ram Ganga Naturals Booking Mail runs every two minutes while the farm user is signed in and connected. It runs node --conditions=react-server --import tsx scripts/booking-mail-worker.ts --send from the project directory. Omit --send for a count only. The worker uses the pooled application connection from .env.production.local and BREVO_API_KEY plus WHOLESALE_ALERT_EMAILS from .env.local. Keep these files private and keep the project directory available. Check Task Scheduler’s last result and the pending notice in Bookings after an interruption. The PC needs an IP approved by Brevo. A sleeping PC delays mail until it wakes.

Leave the website’s direct sending credentials unset while using the Windows queue. If moving delivery to an authorised hosted network, stop the Windows task first.

Set BOOKING_SMTP_LOGIN and BOOKING_SMTP_KEY as server secrets for Brevo SMTP with STARTTLS on port 587. On a network approved for Brevo API access you can leave both blank and set BOOKING_BREVO_API_KEY instead. The app uses only one transport per delivery. Set WHOLESALE_ALERT_EMAILS to the approved comma-separated team list. Each request or change of stage sends one receipt or update in the buyer’s language and a separate alert to each team inbox. Replies go to wholesale@rgagro.me. No mailing list is created. Changes to notes alone are silent.

Check pending mail in Bookings before advancing a stage. Review Brevo events first if a request was interrupted. Retry pending emails skips recorded acceptances for the current stage. A timeout can leave acceptance uncertain. Each status is queued with its own delivery charge and tracking details until sent. Deleting a booking also clears its queue. Acceptance does not guarantee inbox delivery.

## Enquiry mail and exceptions

A failed email does not undo a saved request. Configure the verified Brevo sender, reply address and production API key after approval. The four internal recipients are supplied through WHOLESALE_ALERT_EMAILS. Messages are addressed individually. Check the first authorised delivery in Brevo, including any production network restrictions. Review missed requests manually in Enquiries. There is no automatic resend or automatic trader outreach.
