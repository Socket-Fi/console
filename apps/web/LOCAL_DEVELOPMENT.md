# Console preview and acceptance

Start the backend using its `LOCAL_DEVELOPMENT.md`, then run:

```sh
npm ci
VITE_API_URL=http://127.0.0.1:6061/api/v1 npm run dev -- --host 127.0.0.1 --port 5177 --strictPort
```

Open http://127.0.0.1:5177. The amber banner identifies local simulation; login
emails are captured at http://127.0.0.1:8027. Use any test email, copy its code from
that inbox, create a project and open **Domains**. Local sessions are stored
separately from sessions for other API URLs. `VITE_API_URL` is public configuration;
never put server keys, SMTP passwords or client secrets in Vite variables.

## Checks

```sh
npm run lint
npm run build
```

For automated Chrome acceptance with the local backend and frontend running:

```sh
npm install --prefix /tmp/socketfi-console-browser playwright
PLAYWRIGHT_MODULE=/tmp/socketfi-console-browser/node_modules/playwright/index.mjs node scripts/test-local-console.mjs
```

Chrome must be installed. The test completes real local email login, profile and
project creation, Testnet and production simulation, reload persistence and logout.
It also checks generated identifiers, duplicate names, project editing, archive
confirmation, modal keyboard handling, profile persistence and search. It checks
desktop/mobile overflow and captures non-sensitive screens under
`/tmp/socketfi-console-screenshots`. It blocks non-loopback browser requests and
never records login codes, client secrets, tokens or authentication traces.

The tenant screens support initial web RP/origin configuration and status. They do
not yet expose policy edits, factory migrations, Android association verification
or operator governance. Local simulation is not a live-chain acceptance result.

## Project setup flow

Create a project with a display name. The server assigns an identifier
from the name, adding a numeric suffix for collisions within the workspace. The
preview is advisory: concurrent requests are serialized on the workspace account,
and the database enforces uniqueness. Archived identifiers remain reserved. Names
can change later; existing identifiers stay fixed. No identifier migration is needed.

Save the one-time client secret, then open the project. Overview explains the next
steps; Credentials holds client access; Settings holds the name and web
origins. Domains handles the separate custom-passkey verification and activation
flow. A custom domain is optional for SocketFi-hosted sign-in.

If creation has an uncertain outcome, use Check projects before trying again.
Project secrets are never recoverable from the project list; replace a lost secret
through the explicit confirmation flow. Workspace edits stay on the same screen.
Usage does not display invented metrics while analytics is unavailable.

Real TESTNET provisioning uses the backend's `testnet-console.py` runner. It has
a separate workspace database and a blue Testnet banner; sandbox records remain
isolated. Mainnet selection is absent in this mode. Pending registration checks
run every ten seconds while the page is open; cached results are labeled as saved
status. A confirmed domain registration is distinct from user account creation.

The automated browser suite remains sandbox-only and refuses a live backend. Real
DNS changes, activation and wallet creation require explicit live acceptance; do
not switch off DNS verification to make the browser fixture pass.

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


### Localhost acceptance

`scripts/test-localhost-console.mjs` validates the real local TESTNET console's
localhost toggle, port validation, no-DNS review, persistence and responsive layouts.
It also exercises a Chrome virtual WebAuthn authenticator on `http://localhost:3000`.
Provide Playwright through `PLAYWRIGHT_MODULE` if it is installed outside this repo.
The default run creates a synthetic local developer/project and a draft policy;
it does not submit a chain transaction. Local captured email is required.

`SOCKETFI_LIVE_LOCALHOST_ACCEPTANCE=1` additionally submits one TESTNET tenant
registration using the configured registrar. Run only with explicit live-test
approval and an appropriate fee cap. `SOCKETFI_RESUME_LOCALHOST_ACCEPTANCE=1`
uses the most recent synthetic localhost developer in the local inbox and checks
recovery from a simulated lost activation response against that project's existing
confirmed registration. It never sends another activation transaction. These two
modes are mutually exclusive. No real user OTP, token, private key or signed
transaction is written to browser artifacts. Screenshots include public policy
identifiers only; do not enable browser traces that capture credentials.

Live acceptance on 2026-12-29 registered localhost/port 3000 at TESTNET ledger
6499230. No WASM change was required. This proves tenant policy registration;
BLS-backed user-account creation and physical-device acceptance are separate.


### Shared project configuration and form acceptance

Project creation, settings and lists are framework-neutral: one project can serve
web and native integrations. Legacy `appType` records are retained by the server
but are not shown as configuration. Network, origin, RP and native association
requirements remain explicit and independent of SDK choice.

`node scripts/test-domain-form.mjs` exercises the local real-TESTNET console using
synthetic local users. It checks HTTP guidance, accessible inline errors, clearing
on typing and browser clipboard paste, Back navigation, the shared project selector,
framework-neutral project creation, and all routed screens at desktop/compact widths.
It creates draft public-domain policies but never verifies DNS, activates a tenant,
submits a transaction, rotates credentials or archives projects. Set
`PLAYWRIGHT_MODULE` if Playwright is installed outside the repository.

## Action feedback and project navigation

Domain actions, project/workspace saves and managed-account setup failures use
`ActionNotification` with the shared `useActionFeedback` hook. Success messages
close after 6.5 seconds; errors remain dismissible. Hover, keyboard focus and a
hidden tab pause confirmation dismissal. Input changes clear obsolete feedback,
and repeated background errors are deduplicated until the next explicit attempt.
Field validation stays with the relevant input. Persistent domain status remains
on the page; it does not trigger a confirmation when reopening an active domain.

Close project returns directly to the project list from project/domain settings.
Unsaved project edits or domain configuration require discard confirmation.

Run `npm run lint && npm run build`, then run
`node scripts/test-console-notifications.mjs` with Playwright available (or set
`PLAYWRIGHT_MODULE` to its module path) and the frontend on 5177. The browser suite
intercepts all API calls; it covers transient/error feedback, dismissal, responsive
layout, input correction, direct project close and unsaved-edit protection without
calling the live tenant API. Screenshots use synthetic public values only.

### Domain activation feedback and integration details

Unknown activation responses show a neutral checking notification and disable
another activation while the same request is reconciled. Recorded submissions
remain pending until verified; the action response updates the UI without a
second list read that could turn a completed action into a misleading error.
The integration details panel shows abbreviated public IDs, copies their full
values, and offers selectable full identifiers on demand. It never displays
credentials. The notification browser regression covers unknown/pending responses,
no duplicate activation, exact clipboard content and responsive layouts with
intercepted API fixtures only.
