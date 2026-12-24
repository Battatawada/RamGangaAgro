# Payment tests

Use [Payment tests](https://rgagro.me/admin/payments) with an MFA-protected operator account. Create a sample booking using a current Raktshali pack price, quantity and delivery fee. This copies the price at creation. No inventory, real bookings or live payment records are written.

1. Choose Simulator. Pick No emails for a dry run. Choosing a team address sends test messages to that customer address and every configured team inbox.
2. Open the customer page from the dashboard or the customer email. Anyone with this private test link can progress the test. Do not share it publicly.
3. Start the test, leave it pending, then simulate failure. Retry and simulate success. Refresh the dashboard and verify the status, attempt count, price and mail state. A completed test is final. Three attempts are allowed.
4. Use Retry queued emails if needed. Accepted messages are skipped for that event. Provider acceptance is separate from confirmed delivery. Search the provider log for the test reference.
5. Remove the test from the dashboard when finished. This invalidates the link and clears queued test mail. The admin audit log and sent emails remain.

## PhonePe merchant testing

After receiving **test** credentials from PhonePe, add the three PHONEPE_UAT_CLIENT_* values from .env.example to the server environment. Configure the test webhook in PhonePe with SHA authentication and a dedicated username and password. Store these as PHONEPE_UAT_WEBHOOK_USERNAME and PHONEPE_UAT_WEBHOOK_PASSWORD. Keep all credentials private. Deploy again.

- Callback URL is https://rgagro.me/api/phonepe/uat
- Subscribe to checkout.order.completed and checkout.order.failed.
- Select PhonePe sandbox on a new test. Existing simulator records stay simulated.
- The test server uses Standard Checkout v2 on api-preprod.phonepe.com. Only mercury-uat.phonepe.com is accepted as the checkout destination. Return links point to rgagro.me. The return query never sets a payment result.
- On return, the page requests the server status automatically. Check status is also available manually. Authenticated webhooks trigger a fresh order lookup. If a request times out, reconcile the pending attempt before retrying. Do not interpret a browser redirect or failed network request as a payment result.
- Exercise success, failure, pending, duplicate callbacks and retries with the [PhonePe UAT sandbox](https://developer.phonepe.com/payment-gateway/uat-testing-go-live/uat-sandbox). Use only test data.
- Keep PAYMENTS_ENABLED, CHECKOUT_ENABLED and STOREFRONT_ENABLED false. This adapter has no live mode.

Run the development database tests with `npx vitest run tests/integration/payment-test.test.ts`. They stub PhonePe and mail transport and remove the generated test records.
