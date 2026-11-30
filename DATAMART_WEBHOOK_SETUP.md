# DataMart webhook setup

## Configure the callback

Set the DataMart webhook URL to:

```text
https://datasell.store/api/datamart-webhook
```

The root callback `https://datasell.store/` is also accepted for compatibility with the URL already present in the DataMart dashboard. The GET health check remains at `/api/datamart-webhook`.

Enable the documented events:

- `order.created`
- `order.processing`
- `order.waiting`
- `order.completed`
- `order.failed`
- `order.refunded`

## Signature secret

Set `DATAMART_WEBHOOK_SECRET` in the server environment to the same secret configured in DataMart. Do not put it in frontend code, commit it, or print it in logs. The endpoint rejects unsigned or invalidly signed callbacks with HTTP 401. If a webhook secret was previously committed or shared, rotate it in DataMart and update the server environment.

The server validates `X-DataMart-Signature` as HMAC-SHA256 using the raw request body (and the documented JSON serialization format), with a timing-safe comparison.

## Payload

DataMart sends the event and order fields in the documented nested format:

```json
{
  "event": "order.completed",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "data": {
    "orderId": "60f1e5b3e6b39812345678",
    "orderReference": "GN-AB12CD34",
    "transactionId": "TRX-a1b2c3d4",
    "phone": "0551234567",
    "network": "YELLO",
    "capacity": 5,
    "price": 23.00,
    "status": "completed",
    "createdAt": "2024-01-15T10:28:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  }
}
```

The handler matches transactions using the saved order reference or vendor transaction/purchase IDs. It persists DataMart's status values without converting `pending`, `waiting`, `processing`, `completed`, `failed`, `refunded`, or `cancelled` to a time-based estimate. Failed and refunded events credit the user's wallet at most once.

An unrecognized order reference is acknowledged with HTTP 200 and `{ "received": true, "matched": false }`, which avoids retrying test events that do not correspond to a website purchase. Signature and payload errors return an explicit 4xx response; processing failures return 500 so DataMart can retry.

## Status polling fallback

The dashboard and orders page refresh while open. `GET /api/orders` checks up to five recent active orders through DataMart's `GET /api/order-status/:reference` endpoint, with a 30-second per-order interval. This keeps the API key server-side and provides a fallback if a webhook is delayed.

Authenticated users can also call `GET /api/order-status/:transactionId` for one of their own local transaction IDs. Admins can trigger `POST /api/admin/sync-datamart-orders`.

## Local diagnostic utility

`test-datamart-webhook.js` sends diagnostic requests to `BASE_URL` and requires `DATAMART_WEBHOOK_SECRET`. It creates synthetic references and must not be used against production for routine validation. The network-free provider tests are run with:

```powershell
node --test tests\datamart-integration.test.js
```
