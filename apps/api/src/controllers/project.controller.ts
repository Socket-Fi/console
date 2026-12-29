import { asyncHandler } from "../utils/async-handler.js";
import {
  archiveProject,
  ensureManagedPaymaster,
  createProject,
  getProject,
  listProjects,
  rotateKeys,
  rotateSecret,
  serializeProject,
  updateProject,
} from "../services/project.service.js";

export const createProjectHandler = asyncHandler(async (req, res) => {
  const result = await createProject(req.user!.id, {
    ...req.body,
    ipAddress: req.ip,
    userAgent: req.get("user-agent"),
  });

  res.status(201).json({
    success: true,
    data: {
      project: serializeProject(result.project),
      paymaster: result.paymaster,
      clientSecret: result.clientSecret,
    },
  });
});

export const listProjectsHandler = asyncHandler(async (req, res) => {
  const projects = await listProjects(req.user!.id);
  res.json({
    success: true,
    data: { projects: projects.map(serializeProject) },
  });
});

export const getProjectHandler = asyncHandler(async (req, res) => {
  const projectId = Array.isArray(req.params.projectId)
    ? req.params.projectId[0]
    : req.params.projectId;

  if (!projectId) {
    return res.status(400).json({
      success: false,
      error: "Project ID is required",
    });
  }
  const project = await getProject(req.user!.id, projectId);
  res.json({ success: true, data: { project: serializeProject(project) } });
});

export const updateProjectHandler = asyncHandler(async (req, res) => {
  const projectId = Array.isArray(req.params.projectId)
    ? req.params.projectId[0]
    : req.params.projectId;

  if (!projectId) {
    return res.status(400).json({
      success: false,
      error: "Project ID is required",
    });
  }
  const project = await updateProject(req.user!.id, projectId, {
    ...req.body,
    ipAddress: req.ip,
    userAgent: req.get("user-agent"),
  });

  res.json({ success: true, data: { project: serializeProject(project) } });
});

export const archiveProjectHandler = asyncHandler(async (req, res) => {
  const projectId = Array.isArray(req.params.projectId)
    ? req.params.projectId[0]
    : req.params.projectId;

  if (!projectId) {
    return res.status(400).json({
      success: false,
      error: "Project ID is required",
    });
  }
  await archiveProject(req.user!.id, projectId);
  res.status(204).send();
});

export const rotateSecretHandler = asyncHandler(async (req, res) => {
  const projectId = Array.isArray(req.params.projectId)
    ? req.params.projectId[0]
    : req.params.projectId;

  if (!projectId) {
    return res.status(400).json({
      success: false,
      error: "Project ID is required",
    });
  }
  const credentials = await rotateSecret(req.user!.id, projectId);
  res.json({ success: true, data: credentials });
});

export const rotateKeysHandler = asyncHandler(async (req, res) => {
  const projectId = Array.isArray(req.params.projectId)
    ? req.params.projectId[0]
    : req.params.projectId;

  if (!projectId) {
    return res.status(400).json({
      success: false,
      error: "Project ID is required",
    });
  }
  const credentials = await rotateKeys(req.user!.id, projectId);
  res.json({ success: true, data: credentials });
});

export const ensureManagedPaymasterHandler = asyncHandler(async (req, res) => {
  const project = await ensureManagedPaymaster(req.user!.id, String(req.params.projectId));
  res.json({ success: true, data: { project: serializeProject(project) } });
});
