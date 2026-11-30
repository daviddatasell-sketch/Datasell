# DataMart Purchase and Order Status Integration

## Provider routing

The existing website purchase endpoint, `POST /api/purchase-data`, is unchanged. MTN, Telecel, and AirtelTigo packages all route to DataMart's `POST /api/purchase` endpoint. Website network codes are translated to DataMart's `YELLO`, `TELECEL`, and `AT_PREMIUM` values. Each provider purchase includes an idempotency key based on the Firebase transaction ID.

The purchase response's `orderReference`, purchase ID, transaction reference, and initial status are saved to the transaction record. Wallet pricing, discounts, and stock checks remain in the website flow.

## Verify Number

The authenticated dashboard has a **Verify Number** action below Fund and Verify Payment. It calls `POST /api/verify-number`, which validates and normalizes a Ghanaian number before proxying to DataMart's `POST /api/developer/verify-number`.

The check is non-charging and does not place an order. DataMart's endpoint is MTN-specific and currently permits two checks per minute per API key. The website applies the same two-check limit and surfaces provider `429` and `503` responses.

## Status updates

DataMart status values are stored and displayed as `pending`, `waiting`, `processing`, `completed`, `failed`, `refunded`, or `cancelled`; the website no longer turns an old `processing` order into a delivered order based on elapsed time.

Configure DataMart webhooks to either:

- `POST https://datasell.store/api/datamart-webhook` (recommended), or
- `POST https://datasell.store/` (supported for compatibility with the current dashboard configuration).

Set `DATAMART_WEBHOOK_SECRET` in the server environment to the webhook secret configured with DataMart. Signed webhook events update transactions by order reference and vendor transaction IDs. Failed and refunded events credit the user's wallet at most once.

While the dashboard or orders page is open, it refreshes every 30 seconds. The authenticated `GET /api/orders` endpoint checks up to five recent active orders, no more often than every 30 seconds per order, using DataMart's `GET /api/order-status/:reference` endpoint. The server keeps the DataMart API key private. `GET /api/order-status/:transactionId` remains available for an authenticated owner to refresh one transaction.

`POST /api/admin/sync-datamart-orders` is available to admins to trigger a manual refresh of active orders.

## Configuration and verification

Set these server environment variables:

- `DATAMART_API_KEY`
- `DATAMART_WEBHOOK_SECRET`

Do not put either secret in frontend code or commit them to the repository. The DataMart delivery-tracker script is not embedded in the browser because it requires an API key in a client-visible script tag; the website's order UI instead uses its authenticated server routes.

Focused, network-free integration tests:

```powershell
node --test tests\datamart-integration.test.js
```

The test utilities in `test-datamart-webhook.js` send requests to `BASE_URL`; do not point them at production when validating a change.
