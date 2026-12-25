# Architecture and data model

```mermaid
flowchart LR
  S[Shopper UI] --> API[Fetch client]
  O[Operations UI] --> API
  API --> HTTP[Spring Security / CSRF]
  HTTP --> Auth[AuthController]
  HTTP --> Store[StoreController]
  Auth --> Identity
  Identity --> Fixtures
  Store --> Service[StoreService]
  Fixtures --> DAL[Spring Data repositories]
  Identity --> DAL
  Service --> DAL
  DAL --> DB[(PostgreSQL)]
  Flyway --> DB
```

The frontend uses independent storefront and operations layouts, shared dialogs and a centralized API client. The JVM serves the built assets in the Mac launcher. Compose uses Nginx for static files and the same-origin API proxy. A single Spring process keeps stock, payments, refunds and order history in one transaction boundary.

## Schema

```mermaid
erDiagram
  MEMBER ||--o{ SALE : owns
  CUSTOMER ||--o{ SALE : receives
  SALE ||--|{ SALE_ITEM : contains
  PRODUCT ||--o{ SALE_ITEM : matches
  MEMBER ||--o{ SHOP_EVENT : performs
  SALE o|--o{ SHOP_EVENT : changes
  PRODUCT o|--o{ SHOP_EVENT : changes
  MEMBER {
    uuid id PK
    uuid space
    varchar email UK
    varchar name
    varchar hash
    varchar role
  }
  CUSTOMER {
    uuid id PK
    uuid space
    varchar email
    varchar name
    varchar address
    bigint revision
  }
  PRODUCT {
    uuid id PK
    uuid space
    varchar sku
    varchar name
    varchar category
    numeric price
    int units
    int threshold
    int photo
    boolean listed
    bigint revision
  }
  SALE {
    uuid id PK
    bigint ref UK
    uuid owner_id FK
    uuid customer_id FK
    uuid space
    uuid request_id
    text request_body
    numeric total
    varchar status
    varchar payment
    timestamptz placed
  }
  SALE_ITEM {
    uuid sale_id PK,FK
    uuid product_id PK,FK
    varchar name
    int photo
    numeric price
    int quantity
  }
  SHOP_EVENT {
    uuid id PK
    uuid space
    uuid actor FK
    uuid sale_id FK
    uuid product_id FK
    varchar kind
    varchar detail
    int delta
    timestamptz happened
  }
```

The [Flyway migration](../backend/src/main/resources/db/migration/V1__shop.sql) defines every column, index and constraint. Product SKUs and customer emails are unique within a workspace. Orders store a buyer, address and email snapshot. Line items preserve the original name, photo index and price through catalog changes. Order numbers use a sequence. Gaps after rollbacks are expected.

## Checkout

1. Lock the authenticated customer account and check its request ID. An identical retry returns the original order. Reusing the ID with different contents returns 409.
2. Reject duplicate lines. Lock the requested products in database UUID order within the caller's workspace. Competing checkouts for the same stock wait for the existing transaction.
3. Validate visibility, quantities and current prices. Apply stock decrements, calculate totals with BigDecimal and update the matching customer contact. A simulated decline throws a runtime exception to roll back these changes.
4. Save the order, lines and audit events in one transaction. The browser reloads its role-scoped snapshot on success. Separate sessions use Refresh. Snapshot reads use repeatable read.

## Fulfillment and cancellation

```mermaid
stateDiagram-v2
  [*] --> PAID
  PAID --> PACKING
  PACKING --> SHIPPED
  SHIPPED --> DELIVERED
  PAID --> CANCELLED
  PACKING --> CANCELLED
```

A status change locks the order. Only the owner or a staff member within the same workspace can cancel before dispatch. Cancellation adds back each quantity under product locks and marks payment refunded. A second request sees a terminal state. Inventory adjustments check the version last seen by the operator. Database checks enforce nonnegative stock and consistency between cancelled and refunded states.

## Design choices

Roles are enforced in Spring Security and order access is checked against ownership and workspace. Passwords are BCrypt hashes. Sessions use an HttpOnly SameSite Strict cookie with CSRF protection and a 30-minute idle timeout. The demo creates separate identities and data per workspace. Only a configured non-demo administrator can provision staff.

All current consumers read PostgreSQL. The event table and order timeline support the local workflow without Kafka. If a warehouse service eventually needs independent delivery, add a durable transactional outbox, a publisher keyed by order ID and an idempotent consumer keyed by event ID. Avoid sending messages inside the stock transaction.

The dashboard reports currently captured orders grouped by placement date in the browser's local timezone. Refunds remove the original order from the totals. Inventory thresholds trigger in-app indicators. Seed activity represents imported history with opening stock already set. Only new stock changes have item-level event deltas.
