import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/async-handler.js";
import { listTenants, saveProductionDraft, verifyProductionDomain, requestProduction, requestTenant, tenantAction, updateTenantPolicy } from "../services/tenant-console.service.js";

export const tenantConsoleRouter = Router();
tenantConsoleRouter.use(requireAuth, (_req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
tenantConsoleRouter.get("/:projectId/tenants", asyncHandler(async (req, res) => {
  res.json({ success: true, data: await listTenants(req.user!.id, String(req.params.projectId)) });
}));
tenantConsoleRouter.post("/:projectId/tenants", asyncHandler(async (req, res) => {
  res.json({ success: true, data: await requestTenant(req.user!.id, String(req.params.projectId), req.body) });
}));
tenantConsoleRouter.post("/:projectId/tenants/:id/policy", asyncHandler(async (req, res) => {
  res.json({ success: true, data: await updateTenantPolicy(req.user!.id, String(req.params.projectId), String(req.params.id), req.body) });
}));
tenantConsoleRouter.post("/:projectId/tenants/:id/:action", asyncHandler(async (req, res) => {
  res.json({ success: true, data: await tenantAction(req.user!.id, String(req.params.projectId), String(req.params.id), String(req.params.action), req.body) });
}));
tenantConsoleRouter.post("/:projectId/production-access", asyncHandler(async (req, res) => {
  res.json({ success: true, data: await requestProduction(req.user!.id, String(req.params.projectId)) });
}));
tenantConsoleRouter.post("/:projectId/production-access/simulate", asyncHandler(async (req, res) => {
  res.json({ success: true, data: await requestProduction(req.user!.id, String(req.params.projectId), true) });
}));

tenantConsoleRouter.post("/:projectId/production-draft", asyncHandler(async (req, res) => {
  res.json({ success: true, data: await saveProductionDraft(req.user!.id, String(req.params.projectId), req.body) });
}));

tenantConsoleRouter.post("/:projectId/production-domain/verify", asyncHandler(async (req, res) => {
  res.json({ success: true, data: await verifyProductionDomain(req.user!.id, String(req.params.projectId)) });
}));
