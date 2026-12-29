import { timingSafeEqual, createHash } from "node:crypto";

export type ProjectCredential = {
  clientId: string;
  status: string;
  secretHash: string;
  project: { name?: string; status: string; tenantNetworks: string[]; account: { status: string } };
};

export function serviceKeyMatches(actual: unknown, expected: string | undefined): boolean {
  if (typeof actual !== "string" || actual.length > 256 || !expected || expected.length < 32) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(actual), digest(expected));
}

export function createTenantProjectAuth({ lookup, verify }: {
  lookup: (id: string) => Promise<ProjectCredential | null>;
  verify: (hash: string, secret: string) => Promise<boolean>;
}) {
  async function project(clientId: string, secret?: string) {
    if (!/^[A-Za-z0-9._-]{3,128}$/.test(clientId) || (secret !== undefined && (!secret || secret.length > 256))) return null;
    const row = await lookup(clientId);
    if (!row || row.status !== "ACTIVE" || row.project.status !== "LIVE" || row.project.account.status !== "ACTIVE") return null;
    const networks = row.project.tenantNetworks;
    if (!networks.length || networks.some(n => !["TESTNET", "PUBLIC"].includes(n)) || new Set(networks).size !== networks.length) return null;
    if (secret !== undefined && !await verify(row.secretHash, secret)) return null;
    return { clientId: row.clientId, name: row.project.name, networks, status: "active" as const };
  }
  return { lookup: (id: string) => project(id), authenticate: (id: string, secret: unknown) => typeof secret === "string" ? project(id, secret) : Promise.resolve(null) };
}
