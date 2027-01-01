import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { createProductionDomainState, checkProductionDomain } from "./production-domain.service.js";
import { Prisma, ProjectTenant } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { env, enabledNetworks } from "../config/env.js";
import { ApiError, badRequest, conflict, forbidden, notFound } from "../utils/errors.js";

export const policySchema = z.object({
  network: z.enum(["TESTNET", "PUBLIC"]),
  rpId: z.string().trim().toLowerCase().min(3).max(253).regex(/^[a-z0-9]+(?:[a-z0-9.-]*[a-z0-9])?$/),
  origins: z.array(z.string().url().max(512)).min(1).max(8),
  authority: z.string().regex(/^[GC][A-Z2-7]{55}$/),
  localDevelopment: z.boolean().optional(),
}).strict().superRefine((policy, context) => {
  if (policy.localDevelopment === true) {
    if (policy.network !== "TESTNET" || policy.rpId !== "localhost") context.addIssue({ code: "custom", message: "Local development requires TESTNET and the RP ID localhost.", path: ["rpId"] });
    for (const origin of policy.origins) {
      try {
        const url = new URL(origin);
        if (!/^https?:\/\/localhost(?::[1-9][0-9]{0,4})?$/.test(origin) || url.origin !== origin || url.hostname !== "localhost" || url.port === "0") throw new Error();
      } catch { context.addIssue({ code: "custom", message: "Use an exact localhost origin with a valid port.", path: ["origins"] }); }
    }
    if (new Set(policy.origins).size !== policy.origins.length) context.addIssue({ code: "custom", message: "Remove duplicate origins.", path: ["origins"] });
    return;
  }
  if (!policy.rpId.includes(".") || policy.rpId.includes("..")) context.addIssue({ code: "custom", message: "Enter a domain such as example.com.", path: ["rpId"] });
  if (new Set(policy.origins).size !== policy.origins.length) context.addIssue({ code: "custom", message: "Remove duplicate origins.", path: ["origins"] });
  for (const origin of policy.origins) {
    let url: URL;
    try { url = new URL(origin); } catch {
      context.addIssue({ code: "custom", message: "Enter a valid HTTPS origin.", path: ["origins"] });
      continue;
    }
    if (url.protocol !== "https:" || url.origin !== origin || !(url.hostname === policy.rpId || url.hostname.endsWith(`.${policy.rpId}`))) context.addIssue({ code: "custom", message: "Use exact HTTPS origins within the RP domain, without paths.", path: ["origins"] });
  }
}).transform(({ localDevelopment, ...policy }) => ({ ...policy, ...(localDevelopment ? { localDevelopment: true } : {}) }));
const states = ["pending_domain", "verified", "pending_review", "approved", "preparing", "submitted", "active", "suspended", "failed"] as const;
const stateSchema = z.object({
  id: z.string().regex(/^[a-f0-9]{64}$/), network: z.enum(["TESTNET", "PUBLIC"]), status: z.enum(states),
  config: policySchema, revision: z.number().int().nonnegative(),
  dns: z.object({ name: z.string(), value: z.string(), expiresAt: z.number() }).optional(),
  transactionHash: z.string().regex(/^[a-f0-9]{64}$/).nullable().optional(),
  factory: z.string().regex(/^C[A-Z2-7]{55}$/).optional(),
  onChain: z.object({ version: z.number().int().positive(), revision: z.string().regex(/^[0-9]+$/) }).passthrough().nullable().optional(),
  change: z.object({
    action: z.enum(["policy", "authority", "active"]),
    status: z.enum(["pending_domain", "verified", "requested", "preparing", "prepared", "submitted", "confirmed", "failed", "cancelled"]),
    selfService: z.boolean().optional(),
    config: policySchema.optional(),
    dns: z.object({ name: z.string(), value: z.string(), expiresAt: z.number() }).optional(),
    transactionHash: z.string().regex(/^[a-f0-9]{64}$/).nullable().optional(),
  }).nullable().optional(),
}).passthrough();
type State = z.infer<typeof stateSchema>;
const json = (value: unknown) => JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
const actionMap = { verify: "verify-domain", activate: "register-testnet", refresh: "refresh", retry: "retry", "verify-policy": "verify-policy", "request-reactivation": "request-reactivation" } as const;

async function projectFor(accountId: string, projectId: string) {
  const project = await prisma.project.findFirst({ where: { id: projectId, accountId, status: "LIVE" }, include: {
    credentials: { where: { status: "ACTIVE" }, orderBy: { createdAt: "desc" }, take: 1 }, productionRequest: true,
  } });
  if (!project || !project.credentials[0]) throw notFound("Project not found.");
  return project;
}

// No browser-supplied target URLs, project IDs or credentials are forwarded.
async function core(clientId: string, suffix: string, body?: unknown): Promise<State> {
  const base = new URL(env.SOCKETFI_TENANT_API_URL);
  if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash || !env.SOCKETFI_PROJECT_CONTROL_PLANE_KEY) throw new ApiError(503, "tenant_unavailable", "Domain setup is not configured yet.");
  const url = new URL(`/api/tenants/control-plane/projects/${encodeURIComponent(clientId)}/${suffix}`, base);
  let response: Response;
  try {
    response = await fetch(url, { method: body === undefined ? "GET" : "POST", redirect: "error", signal: AbortSignal.timeout(12000),
      headers: { "Content-Type": "application/json", "x-socketfi-control-plane-key": env.SOCKETFI_PROJECT_CONTROL_PLANE_KEY },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  } catch { throw new ApiError(504, "outcome_unknown", "The result could not be confirmed. Refresh the status before trying again."); }
  const envelope = await response.json().catch(() => null);
  if (!response.ok || envelope?.success !== true) {
    throw new ApiError([400, 403, 404, 409, 429].includes(response.status) ? response.status : 503,
      typeof envelope?.code === "string" ? envelope.code : "tenant_unavailable",
      typeof envelope?.error === "string" ? envelope.error : "Domain setup is temporarily unavailable.");
  }
  const result = stateSchema.safeParse(envelope.data);
  if (!result.success) throw new ApiError(502, "invalid_tenant_response", "The domain response could not be verified.");
  return result.data;
}

function view(row: ProjectTenant, stale = false) {
  return { id: row.id, network: row.network, config: row.config, state: row.state,
    updatedAt: row.updatedAt, revision: row.revision, stale, sandbox: env.LOCAL_SANDBOX };
}
function sandboxState(row: ProjectTenant, action: string): State {
  if (!env.LOCAL_SANDBOX) throw forbidden();
  const config = policySchema.parse(row.config);
  let state: State = row.state ? stateSchema.parse(row.state) : {
    id: createHash("sha256").update(JSON.stringify(["local-sandbox", row.projectId, row.network])).digest("hex"),
    network: config.network, status: config.localDevelopment ? "verified" : "pending_domain", config, revision: 0, transactionHash: null,
    ...(config.localDevelopment ? {} : { dns: { name: `_socketfi.${config.rpId}`, value: `socketfi-local=${randomBytes(16).toString("hex")}`, expiresAt: Date.now() + 86400000 } }),
  };
  if (action === "request" && state.status === "pending_domain" && (state.dns?.expiresAt || 0) <= Date.now()) {
    state = { ...state, revision: state.revision + 1,
      dns: { name: `_socketfi.${config.rpId}`, value: `socketfi-local=${randomBytes(16).toString("hex")}`, expiresAt: Date.now() + 86400000 } };
  } else if (action === "verify") {
    if (state.status !== "pending_domain") return state;
    if ((state.dns?.expiresAt || 0) <= Date.now()) throw conflict("This challenge expired. Resume setup to request another.");
    state = { ...state, status: row.network === "PUBLIC" ? "pending_review" : "verified", dns: undefined, revision: state.revision + 1 };
  } else if (action === "activate") {
    if (row.network !== "TESTNET" || state.status !== "verified") throw conflict("Verify the TESTNET domain first.");
    state = { ...state, status: "active", revision: state.revision + 1 };
  } else if (action === "simulate-approval") {
    if (row.network !== "PUBLIC" || state.status !== "pending_review") throw conflict("Submit and verify the production domain first.");
    state = { ...state, status: "active", revision: state.revision + 1 };
  }
  return state;
}
const samePolicy = (left: z.infer<typeof policySchema>, right: z.infer<typeof policySchema>) =>
  JSON.stringify({ ...left, origins: [...left.origins].sort() }) === JSON.stringify({ ...right, origins: [...right.origins].sort() });
async function saveState(row: ProjectTenant, state: State) {
  if (state.network !== row.network || (row.tenantId && state.id !== row.tenantId)) throw new ApiError(502, "tenant_mismatch", "The domain response belongs to another setup.");
  const current = policySchema.parse(row.config);
  const previous = stateSchema.safeParse(row.state);
  if (previous.success && (state.revision < previous.data.revision || (previous.data.factory && state.factory !== previous.data.factory))) throw new ApiError(409, "policy_changed", "The domain response is outdated or belongs to a different factory. Refresh its status.");
  if (state.config.network !== row.network || (state.change?.config && state.change.config.network !== row.network)) throw new ApiError(502, "tenant_mismatch", "The domain response belongs to another network.");
  if (!samePolicy(state.config, current)) {
    const prior = previous.success ? previous.data : null;
    const confirmed = state.change?.action === "policy" && state.change.status === "confirmed" && state.change.config && samePolicy(state.change.config, state.config);
    const advanced = state.onChain && prior?.onChain && state.onChain.version > prior.onChain.version && BigInt(state.onChain.revision) > BigInt(prior.onChain.revision);
    const matchesPending = !prior?.change?.config || ["confirmed", "failed", "cancelled"].includes(prior.change.status) || samePolicy(prior.change.config, state.config);
    if (!confirmed || !advanced || !matchesPending) throw new ApiError(409, "policy_changed", "The new domain has not been confirmed. Refresh its status before continuing.");
  }
  const result = await prisma.projectTenant.updateMany({ where: { id: row.id, revision: row.revision }, data: { tenantId: state.id, config: json(state.config), state: json(state), revision: { increment: 1 } } });
  if (result.count !== 1) throw conflict("The setup changed. Refresh its status.");
  return view(await prisma.projectTenant.findUniqueOrThrow({ where: { id: row.id } }));
}

export async function listTenants(accountId: string, projectId: string) {
  const project = await projectFor(accountId, projectId);
  const rows = await prisma.projectTenant.findMany({ where: { projectId }, orderBy: { createdAt: "asc" } });
  return { sandbox: env.LOCAL_SANDBOX, networks: project.tenantNetworks.filter(network => enabledNetworks.includes(network)), availableNetworks: enabledNetworks,
    productionRequest: project.productionRequest ? { status: project.productionRequest.status, createdAt: project.productionRequest.createdAt } : null,
    tenants: rows.map(row => view(row, !env.LOCAL_SANDBOX)) };
}
function parsePolicy(input: unknown) {
  const parsed = policySchema.safeParse(input);
  if (!parsed.success) {
    const field = String(parsed.error.issues[0]?.path[0] || "");
    const messages: Record<string, string> = {
      rpId: "Passkey domain: enter a domain such as example.com, without https://, a port or a path. For localhost, enable Use localhost on Testnet.",
      origins: "Allowed website origins: enter a full HTTPS origin within your passkey domain, such as https://app.example.com. Use one per line, without a trailing slash, path, query or fragment.",
      authority: "Deployment authority: enter the complete 56-character public Stellar account or contract address, starting with G or C.",
      network: "Select Testnet or Production for this domain setup.",
      localDevelopment: "Choose whether to use localhost for this Testnet setup.",
    };
    const local = typeof input === "object" && input !== null && "localDevelopment" in input && input.localDevelopment === true;
    const httpOrigin = typeof input === "object" && input !== null && "origins" in input && Array.isArray(input.origins) && input.origins.some(origin => typeof origin === "string" && origin.startsWith("http://"));
    if (!local && httpOrigin) messages.origins = "Allowed website origins: use https:// instead of http:// for a custom domain. HTTP is available only with Use localhost on Testnet.";
    const message = local && (field === "origins" || field === "rpId")
      ? "Local development requires Testnet, the RP ID localhost and an exact localhost origin with a port between 1 and 65535."
      : messages[field] || "The domain setup contains unsupported fields. Reload the page and try again.";
    const fields = [...new Set(parsed.error.issues.map(issue => String(issue.path[0] || "")))];
    const fieldErrors = Object.fromEntries(fields.filter(field => messages[field]).map(field => {
      const text = local && (field === "origins" || field === "rpId") ? message : (messages[field] || message);
      const detail = text.replace(/^[^:]+: /, "");
      return [field, [detail.charAt(0).toUpperCase() + detail.slice(1)]];
    }));
    throw badRequest(message, { fieldErrors });
  }
  return { ...parsed.data, origins: [...parsed.data.origins].sort() };
}
export function isProductionDraft(state: unknown): boolean {
  return typeof state === "object" && state !== null && "status" in state && state.status === "draft";
}
export async function saveProductionDraft(accountId: string, projectId: string, input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw badRequest("Enter a Mainnet domain configuration.");
  const { expectedRevision, ...body } = input as Record<string, unknown>;
  if (!Number.isSafeInteger(expectedRevision) || Number(expectedRevision) < 0) throw badRequest("Refresh the draft before saving.");
  const config = parsePolicy(body);
  if (config.network !== "PUBLIC") throw badRequest("This draft is for Mainnet only.");
  await projectFor(accountId, projectId);
  const row = await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM projects WHERE id = ${projectId} AND account_id = ${accountId} FOR UPDATE`;
    const project = await tx.project.findFirst({ where: { id: projectId, accountId, status: "LIVE" }, include: { credentials: { where: { status: "ACTIVE" }, orderBy: { createdAt: "desc" }, take: 1 } } });
    if (!project?.credentials[0]) throw notFound();
    const existing = await tx.projectTenant.findUnique({ where: { projectId_network: { projectId, network: "PUBLIC" } } });
    if (existing) {
      if (existing.tenantId || !isProductionDraft(existing.state)) throw conflict("Mainnet verification has already started. Resume that setup instead.");
      if (existing.revision !== expectedRevision || existing.clientId !== project.credentials[0].clientId) throw conflict("This draft changed. Refresh it before saving.");
      return tx.projectTenant.update({ where: { id: existing.id }, data: { config: json(config), state: json(createProductionDomainState(projectId, project.credentials[0].clientId, config)), revision: { increment: 1 } } });
    }
    if (expectedRevision !== 0) throw conflict("Refresh the project before saving.");
    return tx.projectTenant.create({ data: { projectId, network: "PUBLIC", clientId: project.credentials[0].clientId, config: json(config), state: json(createProductionDomainState(projectId, project.credentials[0].clientId, config)) } });
  });
  // Drafts are console records only. No core API, registrar, RPC or network grant.
  return view(row);
}
export async function verifyProductionDomain(accountId: string, projectId: string, resolveTxt?: (name: string) => Promise<string[][]>) {
  const project = await projectFor(accountId, projectId);
  const row = await prisma.projectTenant.findFirst({ where: { projectId, network: "PUBLIC" } });
  if (!row || !isProductionDraft(row.state) || row.tenantId) throw conflict("Open the current Mainnet setup to continue.");
  if (!project.credentials[0] || row.clientId !== project.credentials[0].clientId) throw conflict("Project credentials changed. Refresh the configuration.");
  const config = policySchema.parse(row.config);
  const verified = await checkProductionDomain(row.state, config.rpId, resolveTxt);
  const updated = await prisma.projectTenant.updateMany({ where: { id: row.id, revision: row.revision, clientId: row.clientId }, data: { state: json({ status: "draft", domainVerification: verified }), revision: { increment: 1 } } });
  if (updated.count !== 1) throw conflict("The configuration changed during verification. Refresh and verify its current record.");
  return view(await prisma.projectTenant.findUniqueOrThrow({ where: { id: row.id } }));
}
export async function requestTenant(accountId: string, projectId: string, input: unknown) {
  const config = parsePolicy(input);
  if (!enabledNetworks.includes(config.network)) throw forbidden("This console does not submit to that network.");
  await projectFor(accountId, projectId);
  const row = await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM projects WHERE id = ${projectId} FOR UPDATE`;
    const project = await tx.project.findFirst({ where: { id: projectId, accountId, status: "LIVE" }, include: { credentials: { where: { status: "ACTIVE" }, orderBy: { createdAt: "desc" }, take: 1 } } });
    if (!project?.credentials[0]) throw notFound();
    if (!project.tenantNetworks.includes(config.network)) throw forbidden("Request production access before configuring a production domain.");
    const existing = await tx.projectTenant.findUnique({ where: { projectId_network: { projectId, network: config.network } } });
    if (existing) {
      if (JSON.stringify(policySchema.parse(existing.config)) !== JSON.stringify(config)) throw conflict("A different setup already exists on this network. Resume the existing setup.");
      if (isProductionDraft(existing.state)) {
        if (existing.clientId !== project.credentials[0].clientId) throw conflict("Project credentials changed. Refresh the configuration.");
        return tx.projectTenant.update({ where: { id: existing.id }, data: { state: Prisma.JsonNull, revision: { increment: 1 } } });
      }
      return existing;
    }
    return tx.projectTenant.create({ data: { projectId, network: config.network, clientId: project.credentials[0].clientId, config: json(config) } });
  });
  const state = env.LOCAL_SANDBOX ? sandboxState(row, "request") : await core(row.clientId, "requests", config);
  return saveState(row, state);
}
export async function updateTenantPolicy(accountId: string, projectId: string, id: string, input: unknown) {
  const project = await projectFor(accountId, projectId);
  const row = await prisma.projectTenant.findFirst({ where: { id, projectId } });
  if (!row) throw notFound();
  if (!enabledNetworks.includes(row.network) || !project.tenantNetworks.includes(row.network)) throw forbidden("Access to this network is not enabled.");
  if (env.LOCAL_SANDBOX) throw conflict("Domain revisions require a connected factory.");
  const parsed = z.object({ expectedRevision: z.number().int().nonnegative(), config: policySchema }).strict().safeParse(input);
  if (!parsed.success) { if (input && typeof input === "object" && "config" in input) parsePolicy(input.config); throw badRequest("Refresh the domain configuration before saving."); }
  if (parsed.data.expectedRevision !== row.revision || !row.tenantId) throw conflict("The setup changed. Refresh its status before updating.");
  const state = stateSchema.safeParse(row.state), config = parsePolicy(parsed.data.config), active = policySchema.parse(row.config);
  if (!state.success || !["active", "suspended"].includes(state.data.status)) throw conflict("Finish the current registration before updating its domain.");
  if (config.network !== row.network || config.authority !== active.authority) throw conflict("A domain update cannot change its network or deployment authority.");
  if (samePolicy(config, active)) throw conflict("Enter a different domain or origin to create a new policy version.");
  return saveState(row, await core(row.clientId, `tenants/${row.tenantId}/policy`, { config, expectedRevision: state.data.revision }));
}
export async function tenantAction(accountId: string, projectId: string, id: string, action: string, input: unknown = {}) {
  const project = await projectFor(accountId, projectId);
  const row = await prisma.projectTenant.findFirst({ where: { id, projectId } });
  if (!row) throw notFound();
  if (!enabledNetworks.includes(row.network)) throw forbidden("This console does not submit to that network.");
  if (!project.tenantNetworks.includes(row.network)) throw forbidden("Access to this network is not enabled.");
  if (["verify-policy", "request-reactivation"].includes(action)) {
    const intent = z.object({ expectedRevision: z.number().int().nonnegative() }).strict().safeParse(input);
    if (!intent.success || intent.data.expectedRevision !== row.revision) throw conflict("The domain update changed. Refresh and review it before continuing.");
  }
  if (action === "resume") return requestTenant(accountId, projectId, row.config);
  if (!Object.prototype.hasOwnProperty.call(actionMap, action) && !(env.LOCAL_SANDBOX && action === "simulate-approval")) throw notFound();
  if (!row.tenantId) throw conflict("Resume setup before continuing.");
  const state = env.LOCAL_SANDBOX ? sandboxState(row, action) : await core(row.clientId, `tenants/${row.tenantId}/${actionMap[action as keyof typeof actionMap]}`, ["verify-policy", "request-reactivation"].includes(action) ? { expectedRevision: stateSchema.parse(row.state).revision } : {});
  return saveState(row, state);
}
export async function requestProduction(accountId: string, projectId: string, simulate = false) {
  await projectFor(accountId, projectId);
  if (simulate && !enabledNetworks.includes("PUBLIC")) throw forbidden("Production simulation is unavailable on this console.");
  if (simulate && !env.LOCAL_SANDBOX) throw notFound();
  await prisma.$transaction(async tx => {
    await tx.productionRequest.upsert({ where: { projectId }, create: { projectId, status: simulate ? "approved" : "pending" }, update: simulate ? { status: "approved" } : {} });
    if (simulate) await tx.project.update({ where: { id: projectId }, data: { tenantNetworks: ["TESTNET", "PUBLIC"] } });
    await tx.auditLog.create({ data: { accountId, action: "PROJECT_UPDATED", metadata: { projectId, action: simulate ? "sandbox-production-approval" : "production-review-request" } } });
  });
  return listTenants(accountId, projectId);
}
