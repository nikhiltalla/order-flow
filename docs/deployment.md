# Deployment runbook

## Configuration

| Environment | Purpose |
| --- | --- |
| DB_URL | JDBC PostgreSQL URL |
| DB_USER and DB_PASSWORD | Database role and private password |
| TEST_DB_URL | Separate disposable PostgreSQL database for integration tests |
| DEMO_ENABLED | Enables private fixture creation and role switching. Off by default in Spring |
| ADMIN_EMAIL and ADMIN_HASH | Reserved store owner email and BCrypt hash |
| BIND_ADDRESS and PORT | Spring bind address and port, default 127.0.0.1 and 8282 |
| WEB_PORT | Compose frontend port, default 5283 |
| COOKIE_SECURE | Enable for HTTPS. Local HTTP requires false |

The Mac launcher sets its own database settings, forces the preview onto loopback and enables demos. The optional owner settings apply to the main store. Pick a previously unregistered address. Generate a BCrypt hash locally with a trusted tool such as htpasswd in interactive BCrypt mode. Store the hash without the username prefix. Preserve dollar signs with literal quoting in .env. Avoid passing raw passwords as command arguments. The first successful owner sign-in creates the administrator. Leave both settings empty to disable this login. Use separate accounts for staff. Never reuse real credentials in a demo.

## Containers

See [the Compose instructions](../README.md#docker-compose). The Spring image uses a Maven build stage and a non-root Java 21 runtime. The Nginx image copies the Vite build and proxies /api to backend:8282. Postgres uses a private volume. The web service can start before Spring is ready. Check GET /api/session and allow time for the Flyway migration. A 502 during startup generally means the proxy cannot reach the API yet. Use docker compose logs backend db for diagnostics. Keep the password consistent with the initialized database.

## AWS option for an authorized private demo

No resources have been provisioned. Review costs and delivery permissions before deployment.

1. Create an encrypted PostgreSQL 17 RDS instance in private subnets. Enable backups, use a dedicated database role and restrict ingress to the application security group. Use the RDS endpoint in DB_URL with hostname verification and a trusted RDS CA certificate.
2. Build the verified frontend and backend images for the chosen ECS architecture. For one ECS Fargate task with both containers sharing a network namespace, change both Nginx upstreams from backend:8282 to 127.0.0.1:8282 before building. Use the original service name for Compose. Scan, tag with the commit ID and push immutable versions to private ECR repositories after approval.
3. Set the backend bind address to loopback within that shared task. Inject DB_PASSWORD and the optional owner settings through Secrets Manager. Use least-privilege task and execution roles. Keep DEMO_ENABLED=false unless intentionally operating an isolated and quota-limited demonstration.
4. Put the frontend behind a private application load balancer, use ACM for HTTPS and restrict ingress to approved networks. Allow only the load balancer to reach the frontend on port 80. Set COOKIE_SECURE=true. Keep the API and database private. Verify forwarded identity and rate limits before any public access.
5. Start with a single task because sessions live in the JVM. Configure readiness checks with a dedicated lightweight endpoint before long-running operation. Exercise the catalog, login, multi-item checkout, cancellation and restart. Monitor application errors, response times, database locks, storage and connection counts. Do not log contact payloads, passwords or cookies.
6. Back up before migrations, use backwards-compatible changes and retain the prior task definition for rollback. Test restoration in a separate database. Stop idle resources and review charges for databases, snapshots, networking, logging and image storage.

## Before accepting external users

Implement verification and recovery, quotas for sign-up, login and demo creation, demo expiry, customer-data retention, a policy for staff provisioning and an independent review of access controls. Add monitoring, a shared session store if scaling out, server-side paging and customer data minimization. Real payment processing would require an independently designed authorization, settlement and reconciliation workflow.
