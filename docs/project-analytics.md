# Project analytics and domain configuration

## Navigation

Projects have four tabs: Overview, Credentials, Domains & origins and Project
settings. The Testnet/Mainnet selector appears only inside Domains & origins.
The project defaults to its own passkey domain; there is no hosted/custom dropdown.
Existing hosted integrations remain supported by their existing API/SDK paths.
Network selection persists in domain links (`?network=PUBLIC&view=domains`).
The old `view=activate` link resolves to the Mainnet domain flow.

Overview is read-only and contains project details, domain status and available
activity. Account settings and Billing are workspace sidebar items. The sidebar
accounts for the environment banner and keeps its footer accessible while the
navigation scrolls independently on compact screens.

Project details, credentials and the paymaster address are shared. Registrations,
funding and sponsorship remain network-specific. Separate network credentials are
not implemented or implied by the domain network selector.

## Domains & origins

App origins are saved project website URLs. The custom passkey policy separately
binds an RP ID and exact permitted origins to a network. Changing saved app URLs
does not rewrite or widen an activated passkey policy. Matching saved HTTPS URLs
can be copied into a new policy for review; the backend still validates every
origin. Localhost remains explicit and Testnet-only.

The console defaults to configuring the project's own RP ID. Existing hosted
applications are not disabled by removing the experience selector.

The managed paymaster sponsors eligible network fees and approves account
creation. Its deployment role cannot authorize spending from a user's wallet.
Sponsorship still depends on enabled policy and network funding. Choosing an own
deployment authority does not configure fee sponsorship.

## Mainnet domain verification and access provisioning

The UI separates configuration, DNS ownership verification and Mainnet access
provisioning. A saved configuration is not an active on-chain tenant.

`POST /api/v1/projects/:projectId/production-draft` accepts the PUBLIC policy and
`expectedRevision` (0 initially). It requires an owned active project and current
credentials. It stores a fresh 24-hour DNS TXT challenge in the existing
ProjectTenant draft state. Tokens are bound to project, client identity, network,
RP ID, sorted origins, authority and a random nonce. Each policy save invalidates
prior ownership verification. Existing drafts without a challenge can generate one.

`POST /api/v1/projects/:projectId/production-domain/verify` checks the stored TXT
record using DNS with bounded lookup time. Exact TXT values are required (including
joined DNS string chunks). Missing, mismatched, expired and unavailable DNS results
have separate errors. A revision/credential comparison prevents an in-flight DNS
result from verifying an edited configuration. No registrar/RPC call or network
grant occurs during ownership verification. Localhost remains Testnet-only.

Mainnet access provisioning records a request for SocketFi's business checks.
The existing administrator access controls remain authoritative; wording changes
cannot enable PUBLIC or bypass factory governance. Actual registration requires
both a provisioned project network and a PUBLIC-enabled server.

The console ownership check is a pre-provisioning check, **not** the core factory
registration proof. When continuing to on-chain registration, the existing core
service issues its own DNS challenge bound to the selected factory policy. The UI
explicitly explains this additional record. Core verification and production
governance have not been bypassed or replaced. There is no Prisma migration.
Deploy the console API before this web UI. No live Mainnet registration was
performed by the fixture-based tests.

## Metrics

`GET /api/v1/projects/:projectId/analytics?network=TESTNET&days=30`

Requires a console session, project ownership and an enabled project/network.
`network` is `TESTNET` or `PUBLIC`; `days` is `7`, `30` or `90`. The server resolves
all current and historical client identities for the owned project; browsers
cannot supply another client identity. Responses are private and not cached.

The console calls the core API's service-authenticated endpoint:
`POST /api/internal/projects/usage` with `{ clientIds, network, days }`.
It uses the existing `SOCKETFI_PROJECT_CONTROL_PLANE_KEY` and
`SOCKETFI_TENANT_API_URL`. Keep that key on the servers only.

Daily UTC series covers custom-domain wallet operations and managed sponsorship:

- Wallet setup requests: durable distinct operations created in the interval.
- Wallets ready: distinct smart account addresses with an active setup and
  completed recovery activation, grouped by their earliest active setup request
  within the selected interval. This is a current-status view, not activation-date
  event history.
- Sponsorship requests: durable receipts prepared before broadcast. These include
  pending or failed submissions and are not confirmed-payment counts.
- Network fees: unavailable. Reserved budgets and transaction fee ceilings are not
  actual settled fees.

Hosted sign-in traffic and total HTTP request counts are not included. The UI
states this scope and never treats missing backend data as zero usage. Failed
queries show an error and retry action. Zero-filled days are returned only after
successful aggregate queries. No user wallet addresses, signing envelopes,
credentials or private operation data are sent to the browser.

## Deployment

Deploy the matching core API first, then this console API, then the web app.
Existing console versions remain compatible. The frontend handles an unavailable
analytics endpoint without inventing data. The console requires no Prisma schema
migration. The core models declare compound indexes on `(clientId, network,
createdAt)` for account operations and sponsorship receipts; verify indexes are
built before enabling analytics at scale. Queries have a four-second database
time limit and a maximum 90-day window; console requests are rate limited.

The local UI update alone does not install either API on a VPS. No new telemetry
collector, HTTP metering, settlement fee reconciliation or historical backfill is
included in this change.

## Validation

- Web: `npm run lint && npm test && npm run build` in `apps/web`.
- API: `npm run typecheck && npm run lint && npm run build`, followed by
  `node --test test/project-analytics.test.mjs test/mainnet-draft.test.mjs test/production-domain.test.mjs` in `apps/api`.
- Browser: start the web app at localhost:5178 with
  `VITE_API_URL=http://127.0.0.1:6061/api/v1`. Run
  `node scripts/test-console-streamline.mjs` from `apps/web`; set
  `PLAYWRIGHT_MODULE` if Playwright is installed outside the project.
  All API responses are synthetic/intercepted. The test performs no live account,
  email, domain-registration, funding or wallet action.

Browser coverage includes project navigation, deep links, unsaved-settings
confirmation, origin reuse, error clearing, hosted/custom instructions, production
review, analytics filters/empty/error/retry states and 1440/390/320px layouts.

Additional browser coverage: Mainnet draft save/reload, network separation, approval
request and pending state, disabled registration on a Testnet-only server, and
sidebar footer reachability at 1440×600, 1024×500, 1024×400, 390×600, 320×568 and
844×390. Browser fixtures do not prove live mainnet activation or live analytics.
