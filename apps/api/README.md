# SocketFi Developer Portal Backend

For an isolated database, captured login emails and the tenant setup preview, see
[Local console setup and integration](LOCAL_DEVELOPMENT.md).

Backend for the SocketFi developer console. See [Deployment](DEPLOYMENT.md) before updating a hosted instance. Built with:

- Node.js + Express.js
- TypeScript
- PostgreSQL
- Prisma ORM
- JWT access tokens + refresh tokens
- Argon2 password and secret hashing
- Zod validation
- Helmet, CORS, rate limiting, audit logs

## Directory structure

```txt
socketfi-dev-portal-backend/
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── types/
│   ├── utils/
│   ├── validators/
│   ├── app.ts
│   └── server.ts
├── docker-compose.yml
├── package.json
├── tsconfig.json
└── .env.example
```

## 1. Install dependencies

```bash
npm install
```

## 2. Start PostgreSQL

```bash
docker compose up -d
```

## 3. Create env file

```bash
cp .env.example .env
```

Update secrets before production:

```env
JWT_ACCESS_SECRET="replace-this-with-a-long-random-access-secret"
JWT_REFRESH_SECRET="replace-this-with-a-long-random-refresh-secret"
```

## 4. Run migrations

```bash
npm run prisma:generate
npm run db:migrate
```

## 5. Optional seed

```bash
npm run db:seed
```

Seed login:

```txt
email: founder@socketfi.com
password: password12345
```

## 6. Start development server

```bash
npm run dev
```

Health check:

```bash
curl http://localhost:6060/api/v1/health
```

## Data model summary

### Account

Stores developer account authentication.

Important fields:

- `id`
- `email`
- `passwordHash`
- `status`
- `createdAt`
- `updatedAt`
- `lastLoginAt`

### AccountProfile

Stores portal workspace/profile info.

Important fields:

- `fullName`
- `companyName`
- `description`

### Project

Matches the current SocketFi portal UI.

Important fields:

- `name`
- `identifier`
- `appType`: legacy `REACT` / `REACT_NATIVE` metadata, retained for compatibility; it does not select SDK support or authorization policy.
- `description`
- `status`

### ProjectDomain

Stores allowed origins for each project.

Example:

```txt
https://contribute.fi
http://localhost:3000
```

### ApiCredential

Stores one or more credential versions per project.

Important fields:

- `clientId`
- `secretHash`
- `secretLast4`
- `status`: `ACTIVE` or `REVOKED`

The raw client secret is returned once during project creation or key rotation.

## API routes

Base URL:

```txt
http://localhost:6060/api/v1
```

### Register

```http
POST /auth/register
```

Body:

```json
{
	"email": "founder@socketfi.com",
	"password": "password12345",
	"fullName": "Shola",
	"companyName": "SocketFi Labs",
	"description": "Building embedded smart wallets"
}
```

### Login

```http
POST /auth/login
```

Body:

```json
{
	"email": "founder@socketfi.com",
	"password": "password12345"
}
```

### Get current account

```http
GET /auth/me
Authorization: Bearer <accessToken>
```

### Refresh token

```http
POST /auth/refresh
```

Body:

```json
{
	"refreshToken": "sf_refresh_..."
}
```

### Logout

```http
POST /auth/logout
```

Body:

```json
{
	"refreshToken": "sf_refresh_..."
}
```

### Create project

```http
POST /projects
Authorization: Bearer <accessToken>
```

A project is shared by web, iOS and Android integrations. SDK/framework choice does
not determine credentials, network access or tenant policy. Only a name is required:

```json
{
  "name": "Contribute App"
}
```

Website origins and a description may also be provided. Configure permitted origins,
networks and passkey policies for the application's actual deployment environments.
Mobile domain associations and verified native signing identities remain separate
security requirements; they are not inferred from a framework label.

The server generates a stable, workspace-unique identifier from the name. Legacy
`identifier` input is accepted but does not override this allocation. Legacy
`appType` input/output is retained for compatibility; omitted creation values use
the existing database default, and omitting it on update preserves old metadata.
There is no credential or data migration for existing projects.

Response includes `clientSecret` once.

### List projects

```http
GET /projects
Authorization: Bearer <accessToken>
```

### Get project

```http
GET /projects/:projectId
Authorization: Bearer <accessToken>
```

### Update project

```http
PATCH /projects/:projectId
Authorization: Bearer <accessToken>
```

Body:

```json
{
	"name": "Contribute App",
	"identifier": "contribute-app",
	"appType": "react",
	"domains": "https://contribute.fi, http://localhost:3000",
	"description": "Updated description"
}
```

### Archive project

```http
DELETE /projects/:projectId
Authorization: Bearer <accessToken>
```

Soft-deletes the project by setting status to `ARCHIVED`.

### Rotate client secret

```http
POST /projects/:projectId/credentials/rotate-secret
Authorization: Bearer <accessToken>
```

Keeps the same `clientId`, returns a new `clientSecret` once.

### Rotate client keys

```http
POST /projects/:projectId/credentials/rotate-keys
Authorization: Bearer <accessToken>
```

Revokes the old active credential and returns a new `clientId` and `clientSecret` once.

## Frontend integration shape

The project response preserves the existing API fields:

```ts
type SocketFiProject = {
	id: string;
	name: string;
	identifier: string;
	appType: "react" | "react-native";
	status: "live" | "disabled" | "archived";
	description: string;
	domains: string;
	domainList: string[];
	clientId: string | null;
	secretLast4: string | null;
	createdAt: string;
	updatedAt: string;
};
```

## Example fetch helper

```ts
const API_URL = "http://localhost:6060/api/v1";

export async function apiFetch(path: string, options: RequestInit = {}) {
	const token = localStorage.getItem("socketfi_access_token");

	const response = await fetch(`${API_URL}${path}`, {
		...options,
		headers: {
			"Content-Type": "application/json",
			...(token ? { Authorization: `Bearer ${token}` } : {}),
			...options.headers,
		},
	});

	const data = response.status === 204 ? null : await response.json();

	if (!response.ok) {
		throw new Error(data?.error?.message || "Request failed");
	}

	return data;
}
```

## Production notes

Before production:

- Use managed PostgreSQL.
- Set strong JWT secrets.
- Restrict CORS to your real frontend domains.
- Add email verification.
- Add password reset.
- Add workspace/team membership if multiple users should manage one company.
- Add structured logs such as Pino.
- Add Sentry or another error tracker.
- Add API key verification middleware for SDK/orchestrator access.

# socketfi-dev-portal-server


## Tenant API project authority

The internal project authority endpoint allows the SocketFi tenant API to verify
the console's existing project credentials. It reuses the current Argon2 hashes;
no second credential database or exported plaintext secrets are required.

Set `SOCKETFI_PROJECT_CONTROL_PLANE_KEY` in both server secret stores. On the API,
set `SOCKETFI_PROJECT_CONTROL_PLANE_URL` to this backend's HTTPS
`/api/v1/internal/socketfi` base URL. Restrict this route at ingress; do not expose
the shared key in frontend variables. The endpoint checks credential/project/account
status and allowed networks on every call. Revocation, secret rotation and project
suspension take effect immediately; outages fail closed in the consuming API.

Apply `20261228180000_tenant_project_networks` with the normal reviewed Prisma
deployment workflow, then regenerate the Prisma client and rebuild. Existing
projects default to TESTNET. The separate `SOCKETFI_CONSOLE_ADMIN_API_KEY` protects
`POST /api/v1/internal/socketfi/projects/:clientId/production-access`, accepting
`{enabled,reviewReference}` with `X-SocketFi-Console-Admin-Key`. Enable production
only after review. The change and audit record commit atomically. Network eligibility
does not approve a factory registration: tenant DNS proof and contract governance
remain mandatory. Never put KYC documents or personal data in review references.

Run `npm run test:tenants`, `npm run typecheck`, `npm run lint` and
`npx prisma validate`. The console tenant dashboard uses these endpoints for DNS and provisioning. Existing project creation
still uses the console's paymaster provisioning integration and must be configured
and tested in the deployment environment. This change does not start a backend,
run a production migration or certify unrelated console flows.
