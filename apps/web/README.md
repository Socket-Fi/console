# SocketFi console web

React developer console for projects, credentials, passkey domains and managed deployment authorities. The backend lives in `../api`.

## Run locally

Use Node.js 24. From this directory:

```sh
npm ci
cp .env.example .env.local
npm run dev -- --port 5177
```

Set `VITE_API_URL=http://127.0.0.1:6061/api/v1` only when using the local console backend. Otherwise the default is `https://console-api.socket.fi/api/v1`. This is a build-time public value. Never expose SMTP credentials, JWT keys or control-plane keys as Vite variables.

## Validate

```sh
npm run lint
npm test
npm run build
```

`test/session.test.mjs` verifies renewal, concurrency, logout and outage behavior. Browser scripts in `scripts/` include isolated fixture checks. Set `PLAYWRIGHT_MODULE` to an installed Playwright module, `CONSOLE_TEST_URL` to the preview URL, and `CONSOLE_TEST_API` to its configured API URL. `test-console-notifications.mjs` and `test-console-session.mjs` intercept all API traffic and perform no live account or chain actions. Other local acceptance scripts require the isolated setup described in LOCAL_DEVELOPMENT.md.

## Sessions and email

Successful OTP verification stores the API session and restores it after reload. Access tokens renew using rotating refresh tokens; revoked sessions require login. Temporary API failures retain the stored session for retry. Sessions are scoped to the API URL, so switching between local and hosted backends requires a separate login. The existing token storage mechanism is browser local storage; HttpOnly-cookie migration is a separate coordinated frontend/API change.

OTP delivery is controlled exclusively by the backend. The local inbox link is restricted to development builds on localhost. It is excluded from hosted production UI.

## Hosting

Deploy this monorepo using the root `vercel.json`; keep the Vercel project Root Directory set to the repository root. Configure `VITE_API_URL` if using an API other than the default. The Vercel frontend does not host the Node/Prisma API.
