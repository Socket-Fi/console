import { z } from "zod";

const appType = z.enum(["react", "react-native"]);
const domains = z.union([z.string(), z.array(z.string())]).optional();

export const createProjectSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(120),
    identifier: z.string().min(1).max(80).optional(),
    // Legacy metadata only; SDK choice never selects auth/network policy.
    appType: appType.default("react"),
    domains,
    description: z.string().max(1000).optional(),
  }),
});

export const updateProjectSchema = z.object({
  params: z.object({ projectId: z.string().min(1) }),
  body: z.object({
    name: z.string().trim().min(1).max(120).optional(),
    identifier: z.string().min(1).max(80).optional(),
    appType: appType.optional(),
    domains,
    description: z.string().max(1000).nullable().optional(),
  }),
});

export const projectIdSchema = z.object({
  params: z.object({ projectId: z.string().min(1) }),
});
