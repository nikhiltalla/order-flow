# OrderFlow

An interactive home-goods storefront and fulfillment workspace. Place a simulated order, open it as a merchant, then follow it back to the shopper's receipt. Java 21, Spring Boot 3.5, PostgreSQL 17, React 19 and Vite 8.

![Studio storefront](docs/screenshots/desktop/01-storefront.png)

## Try the Mac preview

Double-click **Start-OrderFlow.command** in the project root. Leave Terminal running and visit [OrderFlow on localhost](http://127.0.0.1:8282/). The first build needs Java 21, Maven 3.9, Node 22.12+ with npm, PostgreSQL 17 utilities and internet access to download dependencies. The script recognizes Postgres.app, Homebrew and locally cached Maven wrapper distributions.

The launcher serves the production UI and API on loopback port 8282. It creates an isolated cluster on 55476 and stores its data, generated password and cached application under the ignored .local directory. Keep that directory private. Control-C in its terminal stops the launcher. For a source rebuild after stopping it, use `REBUILD=1 ./Start-OrderFlow.command`. PayLedger can run independently.

## Walk through an order

1. Choose **Admin demo** to see analytics immediately, or start with the storefront. A new demo has nine products, eight customer profiles and 36 sample orders. Choose **View storefront** from the dashboard to shop in that same demo. On mobile, open the menu first.
2. Add two Luma lamps and a Cove chair to your bag. At checkout choose **Try demo shopper** if prompted. The USD 641 order uses fictional delivery details. Try **Decline test payment**, then approve the simulation.
3. Save the order number. Switch to **Admin demo** and open **Orders**. Find the order, mark it as packing and check **Inventory**. Luma stock has moved from 18 to 16. Try an adjustment and check the event log.
4. Return to the storefront. Open **My orders** to see the tracking history and print an invoice. Before shipment you can cancel and restore the items. Alternatively, advance to shipped and delivered as staff.
5. Sign out to leave the private demo. A fresh demo starts with its own copy of the fixtures. For persistent customer access, create a separate account with fictional details. Registered users share the main catalog. Demo role switching never grants access to that catalog's admin controls.

![Merchant view](docs/screenshots/desktop/08-dashboard.png)

## Docker Compose

Set a fresh DB_PASSWORD for a new volume. Run these commands from the project root with the Docker engine running.

```sh
(umask 077; set -C; printf 'DB_PASSWORD=%s\nDEMO_ENABLED=true\n' "$(openssl rand -hex 32)" > .env)
docker compose config -q
docker compose up --build
```

Visit [the Nginx storefront](http://127.0.0.1:5283/) after Spring initializes. Only Nginx is exposed to localhost. Stop using `docker compose down`. The named volume persists separately from the Mac launcher.

## Develop and test

Use a dedicated PostgreSQL role with two separate empty databases. Supply DB_USER and DB_PASSWORD via your environment. Use a disposable TEST_DB_URL because the test suite inserts fixtures. Stop the packaged app to free port 8282 before starting Spring in development mode.

```sh
export DB_URL=jdbc:postgresql://127.0.0.1:5432/orderflow
export TEST_DB_URL=jdbc:postgresql://127.0.0.1:5432/merchant_test
export DEMO_ENABLED=true
mvn -B -f backend/pom.xml verify
mvn -f backend/pom.xml spring-boot:run
```

In a second terminal run `cd frontend && npm ci && npm test && npm run build && npm run dev`. Use port 5283. Vite proxies /api to Spring. For browser tests, run `npx playwright install chromium` once from frontend, then `npm run e2e`. With the Mac launcher instead, run the following inside frontend to exercise installed Chrome and regenerate screenshots.

```sh
CHROME_CHANNEL=chrome BASE_URL=http://127.0.0.1:8282 CAPTURE=1 npm run e2e
```

The browser suite creates fictional accounts and private demo shops. Omit CAPTURE to preserve existing images. The helper `scripts/verify.sh` verifies the Maven and npm builds and Compose configuration. Set RUN_BROWSER=1 when the target server is already running.

## Project guide

- [Screenshots and visual assets](docs/gallery.md)
- [Architecture, data model and engineering choices](docs/architecture.md)
- [REST API](docs/api.md)
- [Operational settings and AWS deployment](docs/deployment.md)
- [Interview notes](docs/interview-preparation.md)
- [Test record and limitations](docs/PLAN.md)

## Scope

This is a portfolio simulation. Use fictional customer data. Payments, refunds and shipment changes are simulated. There is no real card collection, carrier integration, tax calculation or outbound email. The catalog uses one stock pool and a fixed library of nine product photos. Each demo creates database rows that persist after sign-out. Disable demo mode before any public rollout until quotas and retention are in place. The application loads a snapshot per workspace and uses in-memory sessions. For high traffic, add server-side pagination, aggregate queries and session sharing before scaling out.
