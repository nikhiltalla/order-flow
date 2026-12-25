# Delivery and verification

One independent application in order-flow. PostgreSQL and the preview run separately from PayLedger. No cloud resources, external repositories or paid services were created.

| Check | Local result |
| --- | --- |
| Java 21, Maven, Hibernate, PostgreSQL 17.5 and Flyway | Build passed and schema migrated |
| Spring integration suite | 11 passed |
| React and Vite production build | Passed |
| Node tests | 4 passed |
| Playwright against Mac launcher | 6 passed |
| Screenshot capture | 17 desktop and 17 emulated mobile PNGs |
| Mac launcher | Verified port 8282, 9 public products and anonymous order isolation |
| Compose and shell scripts | Configuration and shell syntax checks passed |
| Docker engine | Offline, container startup unverified |
| GitHub Actions and AWS | Configuration or instructions only, no remote execution |

The Java suite exercises validation, rollback, last-unit contention, duplicate checkout, refunds, fulfillment, stale updates, historical pricing, workspace separation, registered shopper and staff access, and session protection. Node tests verify filtering, monetary totals, cancellation eligibility and reporting. Chrome ran checkout, decline, fulfillment, correction, cancellation, sign-in, editing, permission and responsive checks. Viewport checks cover 320, 390, 480, 768, 1024, 1080 and 1440 CSS pixels.

A single local process handles this demo. The bag lives in the current React session. Saved SKUs use browser storage. User accounts and order data persist in PostgreSQL. Registered and demo shoppers belong to different stores. Use the same demo session when switching between the two interfaces. The operation log displays the latest 150 events. Refresh after changes made in other tabs. Physical devices, Safari, container startup and cloud deployment were not tested.
