import { createHash, randomBytes } from "node:crypto";
import { Resolver } from "node:dns/promises";
import { ApiError, badRequest, conflict } from "../utils/errors.js";

type Policy = { network: string; rpId: string; origins: string[]; authority: string };
export type DomainVerification = { status: "pending" | "verified"; dns: { name: string; value: string; expiresAt: number }; verifiedAt?: number };
export function createProductionDomainState(projectId: string, clientId: string, policy: Policy, now = Date.now()) {
  if (policy.network !== "PUBLIC") throw badRequest("Mainnet configuration required.");
  const token = createHash("sha256").update(JSON.stringify(["socketfi-console-domain-v1", projectId, clientId, policy.network, policy.rpId, [...policy.origins].sort(), policy.authority, randomBytes(32).toString("hex")])).digest("hex");
  return { status: "draft", domainVerification: { status: "pending", dns: { name: `_socketfi.${policy.rpId}`, value: `socketfi-console=${token}`, expiresAt: now + 86400000 } } };
}
export function domainVerification(state: unknown): DomainVerification | null {
  if (!state || typeof state !== "object" || !("domainVerification" in state)) return null;
  const value = state.domainVerification as DomainVerification;
  if (!value || !["pending", "verified"].includes(value.status) || typeof value.dns?.name !== "string" || typeof value.dns.value !== "string" || !Number.isSafeInteger(value.dns.expiresAt)) return null;
  return value;
}
const resolver = new Resolver({ timeout: 2000, tries: 2 });
export async function checkProductionDomain(state: unknown, rpId: string, resolveTxt: (name: string) => Promise<string[][]> = name => resolver.resolveTxt(name), now = Date.now()) {
  const current = domainVerification(state);
  if (!current || current.dns.name !== `_socketfi.${rpId}`) throw conflict("Generate a verification record for this configuration first.");
  if (current.dns.expiresAt <= now) throw conflict("This verification record expired. Generate a new record to continue.");
  if (current.status === "verified") return current;
  let records: string[][];
  try { records = await resolveTxt(current.dns.name); }
  catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (["ENODATA", "ENOTFOUND"].includes(code || "")) throw badRequest("The verification record was not found. Check the TXT name and value, then allow time for DNS updates.");
    throw new ApiError(503, "dns_unavailable", "DNS could not be checked right now. Your configuration is saved; try again shortly.");
  }
  if (!records.some(parts => parts.join("") === current.dns.value)) throw badRequest("The TXT record does not match this configuration. Copy the current value and try again after DNS updates.");
  return { ...current, status: "verified" as const, verifiedAt: now };
}
