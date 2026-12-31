import { Router } from "express";
import rateLimit from "express-rate-limit";
import { prisma } from "../config/prisma.js";
import { env, enabledNetworks } from "../config/env.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/async-handler.js";
import { createProjectAnalytics } from "../services/project-analytics.service.js";
import { badRequest } from "../utils/errors.js";
const analytics = createProjectAnalytics({
  enabledNetworks,
  lookup: (accountId, projectId) => prisma.project.findFirst({ where: { id: projectId, accountId, status: { not: "ARCHIVED" } }, select: { id: true, name: true, tenantNetworks: true, credentials: { select: { clientId: true } } } }),
  read: async scope => {
    const base = new URL(env.SOCKETFI_TENANT_API_URL);
    if (base.protocol !== "https:" || base.username || base.password || !env.SOCKETFI_PROJECT_CONTROL_PLANE_KEY) throw new Error("Usage unavailable");
    const response = await fetch(new URL("/api/internal/projects/usage", base), { method: "POST", redirect: "error", signal: AbortSignal.timeout(6000),
      headers: { "Content-Type": "application/json", "x-socketfi-control-plane-key": env.SOCKETFI_PROJECT_CONTROL_PLANE_KEY }, body: JSON.stringify(scope) });
    if (!response.ok) throw new Error("Usage unavailable");
    const envelope = await response.json();
    if (envelope?.success !== true) throw new Error("Usage unavailable");
    return envelope.data;
  },
});
export const projectAnalyticsRouter = Router();
projectAnalyticsRouter.get("/:projectId/analytics", requireAuth, rateLimit({ windowMs: 60000, limit: 30, standardHeaders: "draft-7", legacyHeaders: false }), asyncHandler(async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (typeof req.params.projectId !== "string" || Object.keys(req.query).some(key => !["network", "days"].includes(key))) throw badRequest("Invalid analytics request.");
  const data = await analytics(req.user!.id, req.params.projectId, req.query.network, req.query.days);
  res.json({ success: true, data });
}));
