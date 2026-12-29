import { Router } from "express";
import {
  archiveProjectHandler,
  ensureManagedPaymasterHandler,
  createProjectHandler,
  getProjectHandler,
  listProjectsHandler,
  rotateKeysHandler,
  rotateSecretHandler,
  updateProjectHandler,
} from "../controllers/project.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createProjectSchema, projectIdSchema, updateProjectSchema } from "../validators/project.schemas.js";

export const projectRouter = Router();

projectRouter.use(requireAuth);
projectRouter.get("/", listProjectsHandler);
projectRouter.post("/", validate(createProjectSchema), createProjectHandler);
projectRouter.post("/:projectId/paymaster", validate(projectIdSchema), ensureManagedPaymasterHandler);
projectRouter.get("/:projectId", validate(projectIdSchema), getProjectHandler);
projectRouter.patch("/:projectId", validate(updateProjectSchema), updateProjectHandler);
projectRouter.delete("/:projectId", validate(projectIdSchema), archiveProjectHandler);
projectRouter.post("/:projectId/credentials/rotate-secret", validate(projectIdSchema), rotateSecretHandler);
projectRouter.post("/:projectId/credentials/rotate-keys", validate(projectIdSchema), rotateKeysHandler);
