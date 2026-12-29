# Local console and tenant setup

This workspace can run independently of SocketFi's deployed services. Local mode
uses a dedicated PostgreSQL database and Mailpit inbox. Login, profiles, project
credentials and tenant records are persisted. DNS checks, tenant activation and
production approval are explicitly **simulated**; no wallet, paymaster or contract
is created and no email leaves Mailpit.

## Start

Requirements: Node.js, Python 3 and a running Docker daemon.

```sh
python3 scripts/local-console.py setup
python3 scripts/local-console.py start
```

In `socketfi-dev-portal-web`, in another terminal:

```sh
npm ci
VITE_API_URL=http://127.0.0.1:6061/api/v1 npm run dev -- --host 127.0.0.1 --port 5177 --strictPort
```

- Console: http://127.0.0.1:5177
- Captured login emails: http://127.0.0.1:8027
- API: http://127.0.0.1:6061/api/v1

Use a test email such as `developer@example.test`. Enter the code from the local
inbox, complete your profile, create a project, then open **Domains**. Configure
an RP domain, one to eight exact HTTPS origins within that domain, and a Stellar
deployment authority. The authority authorizes deployment; it does not own users'
accounts. Follow verification and activation. The Production tab has a separate
access request and approval simulation.

The helper generates local credentials in `.local/runtime.json` with restricted
file permissions. Keep this ignored file together with the local database volume;
deleting it does not change the database password already stored in PostgreSQL.
It does not load the repository `.env`. Ports bind to loopback only. Stop the API
with Ctrl+C; stop the containers without deleting data with:

```sh
python3 scripts/local-console.py stop
```

## Checks

```sh
npm run lint
npm run typecheck
npm run build
npm run test:tenants
python3 scripts/local-console.py test
```

The local acceptance suite creates synthetic users and projects only in the local
database and reads captured email codes in memory. Never run it against a shared
or production database. Browser acceptance instructions live in the frontend's
`LOCAL_DEVELOPMENT.md`. Local mode refuses a production runtime or non-loopback
database/email configuration.

## Real tenant service integration

Local simulation is not chain or production acceptance. Outside local mode, the
console uses the SocketFi API's authenticated service bridge. Deploy the matching
API bridge before enabling tenant screens in a hosted console. Configure only on
the **console server**, never as Vite variables:

```dotenv
LOCAL_SANDBOX=false
SOCKETFI_TENANT_API_URL=https://api.socket.fi
SOCKETFI_PROJECT_CONTROL_PLANE_KEY=<shared-server-service-credential>
```

Configure the same service credential in SocketFi API. Its console project
introspection must point back to the authoritative console backend (see README).
Keep tenant administrator/governance credentials distinct from this service key.
Use the normal database/JWT/SMTP/CORS settings for that environment, and apply
reviewed migrations with `npm run db:deploy`. The new migration adds tenant setup
and production access request tables; it does not migrate or reset smart accounts.

The browser uses its developer session. The backend checks project ownership,
pins the active client ID, and forwards only that project's operation through the
service bridge. Tenant management does not expose project secrets in the browser.
Initial project creation and secret rotation still have the existing one-time
credential display. Full client-ID rotation is blocked after tenant setup begins;
secret-only rotation remains available.

Production access requests are recorded for operator review. Eligibility approval
through the protected console administration API does **not** activate a domain.
DNS verification and the existing mainnet factory governance approval remain
separate requirements. No KYC documents are collected by these screens.

## Current scope

- One setup per project/network, with persisted status, DNS renewal and recovery
  from an interrupted request. Ambiguous upstream outcomes retain the setup for
  reconciliation; they are not reported as success.
- Existing verified policies are not edited in place by this UI. Governed policy
  changes, factory migrations, Android association setup and tenant suspension
  remain operator workflows in the underlying API.
- Real custom-origin WebAuthn, BLS nodes, on-chain activation and account creation
  still need configured TESTNET acceptance. Production requires a separate rollout.
- Usage analytics is not connected. Local mode does not validate paymaster funding
  or sponsorship, and no operational status is inferred from the console loading.

## Project identifier allocation

POST /projects derives the identifier from the trimmed display name. An identifier
provided by an older client is ignored. Identifiers are unique within an account,
including archived projects: `my-project`, `my-project-2`, and so on. Allocation
locks the account row inside the creation transaction; the existing composite
unique constraint remains authoritative. Name edits do not change identifiers,
and explicit identifier changes are rejected. No schema migration is required.

The local suite includes concurrent duplicate-name creation, normalization,
archived identifier reservation and immutable-identifier checks. These checks do
not certify the live paymaster provisioning path: its external side effect and
the database transaction still need reconciliation and live acceptance before
production rollout.

## Real TESTNET console

The simulator remains available for offline product checks. Use the separate runner
for real DNS and factory transactions. Its PostgreSQL database, MongoDB replica set,
JWT keys and service credentials are separate; simulated tenant records are never
promoted into real records. Login emails stay in the local Mailpit inbox.

1. Deploy the reviewed factory, hosted-account and tenant-account artifacts on
   TESTNET. Obtain the factory admin and voter authorizations to approve the tenant
   code and set a dedicated registrar. Deployment alone does not activate provisioning.
2. Create `.local/testnet-deployment.json` with exactly these public fields:

```json
{
  "factory": "TESTNET_FACTORY_CONTRACT_ID",
  "wasm": "TENANT_ACCOUNT_WASM_HASH",
  "rpcUrl": "https://soroban-testnet.stellar.org",
  "registrarIdentity": "YOUR_TESTNET_ONLY_CLI_IDENTITY"
}
```

The registrar must be a dedicated API signing identity, funded on TESTNET and
approved by factory governance. This development runner reads its CLI secret into
process memory without printing it. An OS non-exportable identity cannot serve
this raw-key API signer; use the deployer/admin's secure store only for governance.
Never configure a mainnet-funded operational key for local development.

3. Run `python3 scripts/testnet-console.py setup`. It preserves the sandbox database,
   creates the separate Testnet database, applies migrations and prepares a loopback
   MongoDB replica set plus a 30-day local TLS certificate. It never deploys contracts.
4. Stop the sandbox API on 6061, then run `python3 scripts/testnet-console.py start`.
   In another terminal run `python3 scripts/testnet-console.py tenant-api`. This
   mounts the existing SocketFi tenant router from `../socketfi-sdk/apps/api`.
   `--api-dir` can point to another verified API checkout.
5. Run the frontend on 5177 with the usual local API URL. Sign in again; the real
   Testnet workspace is separate. Only Testnet is available. Add the DNS record
   shown for a domain you control, verify it and activate the domain.

The internal console bridge uses HTTPS on 6063, and the tenant service uses HTTPS
on 6062. The generated certificate is trusted only by these Node processes;
certificate verification is never disabled. The browser continues to use loopback
HTTP on 6061. Internal ports are not public hosting endpoints.

`python3 scripts/testnet-console.py check` prints public configuration only.
Registration costs are capped by `SOCKETFI_TENANT_TESTNET_MAX_FEE_STROOPS` and actual
confirmation is required. If a transaction is pending, refresh/reconcile it rather
than submit a new one. Domain approval enables account deployment; it does not
create a user's account. BLS account creation remains disabled until real operators
and their approved pool are configured. No fake BLS keys or domain checks are used.

### Hosting requirements

Use managed TLS, private authenticated databases, secret management and protected
internal ingress for hosted deployments; the loopback development compose files
are not production hosting templates. Configure `TRUST_PROXY_HOPS` only to match
your controlled ingress; the default trusts no forwarded headers. Managed paymaster keys are now provisioned automatically in the local real-Testnet
runner. Production
sponsorship, durable operational monitoring, governance signing, real DNS/account
acceptance and independent security review remain separate release gates.

## Localhost development on TESTNET

In the console, select **Testnet → Use localhost**, then enter your development
server port (default 5173). The RP ID is filled as `localhost` and the exact browser
origin is generated, for example `http://localhost:3000`. Review the deployment
authority and activate the configuration. No public domain or DNS TXT record is
needed. The API uses the existing authorized TESTNET registrar to register this
project’s policy on-chain; this is not simulated activation.

Server-side request body:

```json
{
  "network": "TESTNET",
  "rpId": "localhost",
  "origins": ["http://localhost:3000"],
  "authority": "<Stellar G-address or contract C-address>",
  "localDevelopment": true
}
```

The request returns `status: "verified"`, `verificationMethod: "local-development"`
and no DNS challenge. Submit the usual `register-testnet` action, then reconcile
until confirmed; `verified` alone does not mean the policy is on-chain.

Each authenticated project has a distinct tenant even if it uses the same localhost
origin. Only literal `localhost` is supported in this mode, with HTTP or HTTPS and
exact origins. No wildcard, IP address, subdomain, URL path or MAINNET configuration
is accepted. Ports must be 1–65535. Omit default ports (`http://localhost`,
`https://localhost`) because origins use the browser’s canonical serialization.
The console handles this automatically. Additional exact localhost origins can be
provided through the server API, up to the normal eight-origin limit.

The contract receives the same policy structure: SHA-256 of `localhost` plus hashes
of the exact origins. Signer proof, BLS proof, replay protection and authorization
checks are unchanged. MAINNET still requires a verified public domain and approval.
The localhost exemption does not apply to public domains or policy changes to them.

Pass `localDevelopment: true` with the authenticated TESTNET tenant context to
`createTenantPasskey` / `authenticateTenantPasskey` in `@socketfi/react`. These
helpers still require a top-level secure browser context and an exact permitted
origin. Test credentials do not authenticate on your production RP ID.

Open the app using `localhost`, not `127.0.0.1`. On a separate phone, localhost
refers to the phone; use a verified HTTPS development domain for cross-device tests.
An existing active policy cannot be silently edited: changing its allowed ports
requires the established policy-governance flow or a separate test project.

### Managed project accounts

The real-Testnet runner enables `PAYMASTER_PROVISIONING_ENABLED` and points
`SOCKETFI_PAYMASTER_API_URL` at the authenticated local API on HTTPS port 6062.
Project creation provisions the managed key before returning credentials. Existing
projects with a missing address are repaired automatically when their project or
managed domain setup is opened; failures offer Retry setup without credential
replacement. The owner-authenticated `POST /api/v1/projects/:projectId/paymaster`
operation serializes repairs and reuses the API record for the same client ID.

The API uses `POST /api/internal/paymasters/ensure` with the server-only
`SOCKETFI_PROJECT_CONTROL_PLANE_KEY`. This endpoint returns public metadata only.
It neither funds accounts nor enables transaction sponsorship or domain authority.
The private key is encrypted using `PAYMASTER_ENCRYPTION_KEY`; the local runner
persists a separate encryption key in its ignored, mode-0600 runtime state. Preserve
that state when restarting; losing it makes previously stored keys unusable.
The local API initializes the unique client-ID index before serving requests.

For hosted deployments, release API and console changes together; configure the
same control-plane credential on both and a durable API encryption key. The
console must use a trusted HTTPS `SOCKETFI_PAYMASTER_API_URL`. Never expose either
server secret through frontend variables. Do not silently replace managed keys.
Funding, budgets, BLS operators and tenant approval remain separate readiness gates.

Validation: `npm run build && npm run lint`; run `node --test
 test/managed-paymaster.test.mjs test/tenant-project-auth.test.mjs` with the isolated
real-Testnet runner environment (the managed tests stub upstream calls). In the SDK
API run `node --test test/paymaster-control.test.js`. A local browser acceptance
also verified actual encrypted storage and same-address reconciliation on port 5177.
