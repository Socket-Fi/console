# Console backend release

This release adds tenant/domain management, managed project accounts and the
project-credential authority used by the core SocketFi API. It is the backend for
the console currently developed on port 5177. The core API is a separate service.

## Before restarting a hosted instance

1. Back up PostgreSQL and retain the current image for rollback.
2. Preserve existing database credentials and JWT secrets. Review `.env.example`
   for the new configuration names; do not replace deployed secrets with examples.
3. Configure `SOCKETFI_PROJECT_CONTROL_PLANE_KEY` in the console backend and core
   API secret stores. Managed paymaster/tenant requests require matching values.
   Configure `SOCKETFI_CONSOLE_ADMIN_API_KEY` separately for operator approvals.
4. Set `SOCKETFI_PAYMASTER_API_URL` and `SOCKETFI_TENANT_API_URL` to the hosted core
   API. Keep `LOCAL_SANDBOX=false` and `LOCAL_EMAIL_CAPTURE=false` in production.
5. Apply the two new additive Prisma migrations for project network eligibility,
   tenant records and production requests. Existing projects initially get TESTNET
   eligibility; PUBLIC still requires explicit review and approval.
6. Configure valid SMTP credentials and exact console CORS origins. Behind a
   trusted reverse proxy, set `TRUST_PROXY_HOPS` to the actual proxy count and
   prevent direct untrusted access to the backend port.

For a Node deployment:

```sh
npm ci
npm run prisma:generate
npm run typecheck
npm run lint
npm run build
npm run db:deploy
npm start
```

The Dockerfile runs `prisma migrate deploy` at startup. Review migrations and
backup first; rebuilding an image alone does not activate new routes. The Compose
file must pass the new control-plane variables from the server's secret store.
Its historical database example password is not suitable for a fresh production
installation. Changing a Compose password does not rotate an existing database
role; perform that as a separate coordinated operation.

## Core API project authority

Set the core API's `SOCKETFI_PROJECT_CONTROL_PLANE_URL` to
`https://console-api.socket.fi/api/v1/internal/socketfi` when it should authenticate
against this hosted console. Check continuity before replacing a migrated/local
project registry: projects that only exist in a laptop's console are not present
in the hosted PostgreSQL database. Do not silently discard existing accounts or
change their sponsor identity. Reconcile those project records before cutover.

Keep internal routes protected by the shared service key and ingress controls.
Credential rotation, revocation and account/project status are enforced by this
authority. A console login does not authorize a user's smart-account transaction.

## Release checks

Health: `GET /api/v1/health`. Environment metadata: `GET /api/v1/environment`.
Confirm local simulation is disabled, tenant routes require authentication and
the core API can authenticate the intended project before enabling onboarding.
Test an authorized TESTNET project end to end; do not use PUBLIC transactions as
a deployment smoke test.

The matching frontend and backend are also maintained together in
`TinkerPal/socketfi-console`, under `apps/web` and `apps/api`. This standalone
backend repository is retained for the existing VPS checkout during migration.
Future releases should deploy the canonical monorepo's `apps/api` directory.
