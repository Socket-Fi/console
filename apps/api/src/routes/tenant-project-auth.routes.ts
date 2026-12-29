import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { verifySecret } from "../utils/crypto.js";
import { createTenantProjectAuth, serviceKeyMatches } from "../services/tenant-project-auth.service.js";

export const tenantProjectAuthRouter = Router();
const service = createTenantProjectAuth({
  lookup: clientId => prisma.apiCredential.findUnique({ where: { clientId }, include: { project: { include: { account: true } } } }),
  verify: verifySecret,
});
tenantProjectAuthRouter.use((_req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
tenantProjectAuthRouter.post("/projects/:clientId/production-access", async (req, res, next) => {
  try {
    if (!serviceKeyMatches(req.get("x-socketfi-console-admin-key"), env.SOCKETFI_CONSOLE_ADMIN_API_KEY)) { res.status(401).json({ success: false }); return; }
    const { enabled, reviewReference } = req.body || {};
    if (typeof enabled !== "boolean" || !/^[A-Za-z0-9._:-]{1,128}$/.test(reviewReference || "")) { res.status(400).json({ success: false, error: { message: "Provide a production review reference and enabled state." } }); return; }
    const credential = await prisma.apiCredential.findUnique({ where: { clientId: String(req.params.clientId) } });
    if (!credential) { res.status(404).json({ success: false }); return; }
    await prisma.$transaction(async tx => {
      await tx.project.update({ where: { id: credential.projectId }, data: { tenantNetworks: enabled ? ["TESTNET", "PUBLIC"] : ["TESTNET"] } });
      await tx.productionRequest.upsert({ where: { projectId: credential.projectId }, create: { projectId: credential.projectId, status: enabled ? "approved" : "declined" }, update: { status: enabled ? "approved" : "declined" } });
      await tx.auditLog.create({ data: { action: "PROJECT_UPDATED", metadata: { projectId: credential.projectId, action: "tenant-production-access", enabled, reviewReference } } });
    });
    res.json({ success: true });
  } catch (error) { next(error); }
});
tenantProjectAuthRouter.use((req, res, next) => {
  if (!serviceKeyMatches(req.get("x-socketfi-control-plane-key"), env.SOCKETFI_PROJECT_CONTROL_PLANE_KEY)) { res.status(401).json({ success: false }); return; }
  next();
});
tenantProjectAuthRouter.get("/projects/:clientId", async (req, res, next) => {
  try { const data = await service.lookup(String(req.params.clientId)); res.status(data ? 200 : 404).json({ success: !!data, ...(data ? { data } : {}) }); }
  catch (error) { next(error); }
});
tenantProjectAuthRouter.post("/projects/:clientId/authenticate", async (req, res, next) => {
  try { const data = await service.authenticate(String(req.params.clientId), req.body?.secret); res.status(data ? 200 : 401).json({ success: !!data, ...(data ? { data } : {}) }); }
  catch (error) { next(error); }
});
