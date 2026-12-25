# Interview preparation

## Demonstration

Show the dashboard, then switch to the storefront and place a multi-item order. Use a decline first. Switch back to the merchant view and check the same order number, stock values and event log. Mark the order as packing and have the shopper cancel it. Show the refund and restored units. Describe the app as a personal simulation and quote only test results you can reproduce.

## Questions to rehearse

**What protects the last unit from two checkouts?**

StoreService.checkout locks the buyer and then all selected products in database UUID order. Under PostgreSQL READ COMMITTED a competing checkout waits for the locked product, then checks the updated quantity. The integration test races two different buyers for one unit. Exactly one transaction commits, the other returns a conflict, and the final quantity is zero.

**Why optimistic and pessimistic locking?**

A stock adjustment form can stay open while an order arrives. The revision tells the operator that the original number is stale. Checkout instead locks all relevant rows together for a short critical section. Database constraints are a final safeguard. Avoid remote network calls while holding these locks.

**What happens after a browser retry?**

A checkout request ID belongs to one buyer. Repeating an identical payload returns the existing order. Altering the body under the same key yields a conflict. The database uniqueness constraint backs the service check. A fresh dialog generates a new key, so verify order history if the outcome of an interrupted request is uncertain.

**How do you prevent inconsistent refunds?**

A cancellation locks the order and verifies its current state and actor. The product quantities, order status, refund flag and history entries commit together. Replaying the cancellation sees a terminal state. A true payment gateway would require idempotent external requests and reconciliation of asynchronous outcomes.

**Why keep copies of product names and prices?**

A catalog can change tomorrow. A historical invoice must still reproduce the terms at checkout. The order also snapshots delivery details. This duplication means a future data retention policy must cover both profiles and snapshots.

**How does a demo admin differ from the store owner?**

The server creates a separate workspace for a demo. Queries and locks include the workspace ID. Switching roles stays within it. The real store has a reserved owner identity configured by environment. Staff access is limited at the HTTP boundary. The tests check both disallowed writes and access to another shopper's order.

**What would you change for scale?**

Measure lock waits and slow queries. Push sorting, paging and aggregates down to PostgreSQL. Add an outbox and idempotent consumers if an external shipping or notification system needs durable events. The current event log is stored in the same transaction as each change. It does not claim distributed delivery guarantees.
