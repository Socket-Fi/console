import { z } from "zod";
import { ApiError, forbidden, notFound, badRequest } from "../utils/errors.js";
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const payload = z.object({
  clientIds: z.array(z.string()), network: z.enum(["TESTNET", "PUBLIC"]), days: z.number().int(),
  from: z.string().datetime(), asOf: z.string().datetime(), coverage: z.literal("custom-domain"),
  series: z.array(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), setupRequests: count, readyWallets: count, sponsoredRequests: count }).strict()).max(90),
  fees: z.object({ status: z.literal("unavailable"), totalStroops: z.null() }).strict(),
  httpRequests: z.object({ status: z.literal("unavailable"), total: z.null() }).strict(),
}).strict();
type Project = { id: string; name: string; tenantNetworks: string[]; credentials: { clientId: string }[] };
type Dependencies = {
  lookup: (accountId: string, projectId: string) => Promise<Project | null>;
  read: (scope: { clientIds: string[]; network: string; days: number }) => Promise<unknown>;
  enabledNetworks: string[];
};
export function createProjectAnalytics({ lookup, read, enabledNetworks }: Dependencies) {
  return async (accountId: string, projectId: string, network: unknown, days: unknown) => {
    if (typeof network !== "string" || !["TESTNET", "PUBLIC"].includes(network) || (typeof days !== "string" || !["7", "30", "90"].includes(days))) throw badRequest("Choose a supported network and date range.");
    const project = await lookup(accountId, projectId);
    if (!project) throw notFound("Project not found.");
    if (!enabledNetworks.includes(network) || !project.tenantNetworks.includes(network)) throw forbidden("This network is not enabled for your project.");
    const clientIds = [...new Set(project.credentials.map(row => row.clientId))].sort();
    const unavailable = () => new ApiError(503, "analytics_unavailable", "Project activity is temporarily unavailable. Please try again shortly.");
    if (!clientIds.length || clientIds.length > 128) throw unavailable();
    const requestedDays = Number(days);
    let result;
    try { result = payload.parse(await read({ clientIds, network, days: requestedDays })); } catch { throw unavailable(); }
    const from = new Date(result.from), asOf = new Date(result.asOf);
    if (result.network !== network || result.days !== requestedDays || JSON.stringify([...result.clientIds].sort()) !== JSON.stringify(clientIds) ||
        result.series.length !== requestedDays || from > asOf || asOf.getTime() - from.getTime() >= requestedDays * 86400000 ||
        result.series.some((row, index) => row.date !== new Date(from.getTime() + index * 86400000).toISOString().slice(0, 10) || row.readyWallets > row.setupRequests)) throw unavailable();
    const totals = result.series.reduce((sum, day) => ({ setupRequests: sum.setupRequests + day.setupRequests, readyWallets: sum.readyWallets + day.readyWallets, sponsoredRequests: sum.sponsoredRequests + day.sponsoredRequests }), { setupRequests: 0, readyWallets: 0, sponsoredRequests: 0 });
    if (Object.values(totals).some(value => !Number.isSafeInteger(value))) throw unavailable();
    // Return aggregate metrics only, never internal identities or signing material.
    return { projectId: project.id, network, days: requestedDays, from: result.from, asOf: result.asOf, coverage: result.coverage, series: result.series, totals, fees: result.fees, httpRequests: result.httpRequests };
  };
}
