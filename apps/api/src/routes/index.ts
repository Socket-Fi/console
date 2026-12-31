import { projectAnalyticsRouter } from "./project-analytics.routes.js";
import { env, enabledNetworks } from "../config/env.js";
import { tenantConsoleRouter } from "./tenant-console.routes.js";
import { Router } from "express";
import { authRouter } from "./auth.routes.js";
import { projectRouter } from "./project.routes.js";
import { tenantProjectAuthRouter } from "./tenant-project-auth.routes.js";

export const apiRouter = Router();

apiRouter.get("/health", (_req, res) => {
  res.json({ success: true, data: { status: "ok", service: "socketfi-dev-portal-backend" } });
});

apiRouter.get("/environment", (_req, res) => res.json({ success: true, data: { sandbox: env.LOCAL_SANDBOX, networks: enabledNetworks, emailCapture: env.LOCAL_SANDBOX || env.LOCAL_EMAIL_CAPTURE, paymasterProvisioning: !env.LOCAL_SANDBOX && env.PAYMASTER_PROVISIONING_ENABLED } }));
apiRouter.use("/auth", authRouter);
apiRouter.use("/projects", projectAnalyticsRouter);
apiRouter.use("/projects", tenantConsoleRouter);
apiRouter.use("/projects", projectRouter);
apiRouter.use("/internal/socketfi", tenantProjectAuthRouter);
