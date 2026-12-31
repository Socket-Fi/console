# SocketFi Console

Canonical repository: [Socket-Fi/console](https://github.com/Socket-Fi/console).

Developer console and API for SocketFi project credentials, passkey domains, managed deployment accounts and production-access requests.

## Repository layout

| Directory | Service |
| --- | --- |
| `apps/web` | React/Vite console; deploy to Vercel |
| `apps/api` | Express/Prisma API; deploy separately with PostgreSQL and SMTP |

Each app has its own package lock and deployment lifecycle. Node.js 24 is used for frontend builds; the API Dockerfile uses Node.js 22.

## Development

```sh
npm ci --prefix apps/web
npm ci --prefix apps/api
npm run prisma:generate --prefix apps/api
```

For an isolated local sandbox, follow [API local development](apps/api/LOCAL_DEVELOPMENT.md). For real TESTNET integration, follow the TESTNET section there and supply the core API directory explicitly with `--api-dir`; BLS and factory configuration are separate services.

Configure `apps/web/.env.local` with the public `VITE_API_URL`. Backend configuration belongs only in `apps/api/.env` or the server secret store; see [API deployment](apps/api/DEPLOYMENT.md). Never commit either file.

```sh
npm run dev:web
```

## Validation

```sh
npm run check:web
npm run check:api
```

The API fixture suite uses an isolated loopback database and captured development email. It does not certify production SMTP delivery, live contract deployment, or funding.

## Deployment

**Web:** connect this repository to Vercel, keep Root Directory `.` and select Node.js 24. Root `vercel.json` installs/builds `apps/web` and publishes `apps/web/dist`. The default public API is `https://console-api.socket.fi/api/v1`.

**API:** follow [DEPLOYMENT.md](apps/api/DEPLOYMENT.md). Use `apps/api` as the Docker build context. Preserve deployed database/JWT/SMTP credentials, back up PostgreSQL and apply the additive migrations before activating the new routes. Configure the shared core-API control-plane key and separate console approval key. `LOCAL_SANDBOX` and `LOCAL_EMAIL_CAPTURE` must both be false in production. Local mail viewer ports are never production email services.

This repository contains the complete frontend history and the combined console release previously published at `TinkerPal/socketfi-console`. Future coordinated releases belong in `Socket-Fi/console`. The previous repositories remain available; `TinkerPal/socketfi-dev-portal-server` has the matching backend release for the existing VPS checkout.

Reconnect the existing Vercel project to `Socket-Fi/console` to deploy future commits from this repository, keeping its custom domain and environment settings. Pushing this repository does not automatically change an existing Vercel Git integration or VPS checkout. Switching the VPS to `apps/api` is a separate deployment step.

Before switching the core API's project authority to a hosted console, reconcile projects created only in a local database. Moving source code does not migrate project credentials, tenants or sponsor identities.

## Authentication

Email OTP establishes a console session, with short-lived access tokens and rotating refresh tokens. The default lifetimes are 15 minutes and 30 days. Refresh/logout handling and environment isolation are tested. Console login grants project-management access; it never substitutes for a wallet owner's on-chain transaction authorization.

## Project configuration and analytics

See [project analytics and domain configuration](docs/project-analytics.md) for
navigation, origin-policy boundaries, metric definitions and API rollout order.
