# PayU orders on Oracle

Use the approved Ram Ganga Naturals seller account. Verify the merchant identity, registered website, settlement beneficiary and activation in PayU. Check the current postage, cancellation terms and support contacts before launch. Never use a real charge to test the integration without separate authorisation.

## Activation

1. Apply migrations through 0017. Confirm the application login can update checkout state but cannot delete a checkout or rewrite its price.
2. Configure PAYU_LIVE_CLIENT_ID, PAYU_LIVE_CLIENT_SECRET and PAYU_LIVE_MERCHANT_ID in the Oracle service's private runtime environment. Keep them out of builds and source control. Use the [PayU Payment Links credentials](https://docs.payu.in/reference/payment-links-authentication) from the approved merchant. Verify authentication and merchant access before enabling checkout.
3. Check that SITE_URL is https://rgagro.me, APP_ENV is production and the runtime uses the production database. Keep legacy Stripe flags off. Confirm the hosted invoice URL matches the allowed PayU dashboard origin and the live API response contains the required payment fields.
4. Set PAYU_LIVE_ENABLED=true and restart the service. Check /book and /hi/book. Review both sizes, the bulk threshold and representative delivery PINs. The dashboard's Payment tests page remains sandbox-only.
5. To pause new links, set PAYU_LIVE_ENABLED=false and restart. Leave the credentials in place to reconcile existing links. Already-issued links can still be paid until expiry.

## Daily checks

In Admin → Bookings, check outstanding holds and queued mail. Shared inventory is net of active holds. Do not manually deduct stock again. A confirmed PayU order includes its invoice number. In PayU, look up a pending invoice using RGL followed by the first 26 characters of the lowercase checkout ID after removing hyphens.

An unpaid expired link releases the hold after server verification. An unavailable provider, mismatched amount or uncertain result stays pending. Check overdue holds directly with PayU before acting. Keep the Oracle process running for background verification. Retry queued confirmation mail in Bookings after checking the relay logs.

Keep paid records for reconciliation. A refund must be handled separately in PayU. Do not cancel a paid order by deleting it or returning stock before the payment and inventory have been reconciled. Automatic refunds are not implemented.
