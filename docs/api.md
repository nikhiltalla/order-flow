# OrderFlow REST contract

All endpoints are relative to /api. Send application/json. First GET /session, retain the OFSESSION cookie and send the csrf field as X-CSRF-TOKEN on mutations, including login, demo and logout. Refresh /session after changing identity. Role checks use the session principal. The client cannot choose a workspace ID.

| Route | Access and payload | Success |
| --- | --- | --- |
| GET /session | Public | 200 authenticated, csrf, demo |
| GET /shop | Public catalog or current workspace snapshot | 200 user, products, orders, customers, events |
| POST /register | name, email, password (12–72 characters, at most 72 UTF-8 bytes) | 201 customer session |
| POST /login | email, password | 204 session |
| POST /demo | role CUSTOMER, STAFF or ADMIN when enabled | 201 private demo session |
| POST /logout | Empty object | 204 |
| POST /checkout | Customer, checkout body below | 200 order, including on exact retry |
| GET /orders/{id}/events | Order owner or operations team | 200 chronological tracking events |
| PATCH /orders/{id} | status field, see transitions below | 200 updated order |
| POST /admin/products | Admin, product definition | 201 product with zero units |
| PUT /admin/products/{id} | Admin, product definition including revision | 200 product |
| POST /ops/products/{id}/adjust | Staff or admin, delta, reason, revision | 200 updated product |
| POST /ops/customers | Staff or admin, name, email, address | 201 contact |
| PUT /ops/customers/{id} | Staff or admin, name, email, address, revision | 200 updated contact |
| POST /admin/staff | Main store owner, name, email, password | 201 staff login |

Anonymous visitors see listed products. Shoppers see their own orders. Staff and admins see all products, customers, orders and up to 150 recent events in their workspace. An order has id, ref, customerId, buyer, email, address, total, status, payment, placed and items. All dates are ISO instants. Monetary amounts are USD decimals.

## Example checkout

Replace productId and price with current values from GET /shop in the same session. Use a fresh UUID per intended checkout and keep it unchanged for retries of that request.

```json
{
  "requestId": "1d1cfa83-3603-4938-b835-9d0b0811a387",
  "name": "Avery Chen",
  "address": "121 Cedar Lane, Portland, OR 97205",
  "payment": "APPROVE",
  "items": [
    {"productId": "23576d12-9046-4d35-82cd-92ec060675c7", "quantity": 2, "price": 148}
  ]
}
```

Use DECLINE to exercise rollback. No payment details are accepted. Send 1–30 unique items and 1–30 units each. Prices must match the server at checkout. Order refs are display numbers. Use UUIDs in path variables.

Staff move orders from PAID through PACKING, SHIPPED and DELIVERED in order. Staff and the owning shopper can send `{"status":"CANCELLED"}` during PAID or PACKING. Cancellation restores inventory and marks the payment REFUNDED.

## Product definition

```json
{
  "sku": "OF-950",
  "name": "Cedar Chair",
  "category": "Seating",
  "description": "A sample chair for the studio shop.",
  "price": 320,
  "threshold": 4,
  "photo": 1,
  "listed": true
}
```

Photo is an index from 0 through 8 into the local product sheet. Add revision for edits. Adjust with a separate payload such as `{"delta":8,"reason":"Receiving shipment","revision":0}`. Use the actual returned version. Hiding a product preserves past invoices. Updating a customer changes the contact record. Login credentials and previous order snapshots are separate.

## Errors

Expect 400 for malformed input, 401 for missing or incorrect authentication, 403 for forbidden permissions or CSRF, 404 for missing or inaccessible records, 409 for stale revisions, inventory or lifecycle conflicts, and 422 for a declined simulation or invalid stock adjustment. Application errors include a message. Authentication failures at the security filter may return empty bodies. Refresh the snapshot before retrying a conflict.
