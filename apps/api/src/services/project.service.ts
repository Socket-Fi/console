import {
  ApiCredentialStatus,
  AppType,
  AuditAction,
  ProjectStatus,
  Project,
  ProjectDomain,
  ApiCredential,
} from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { provisionManagedPaymaster, managedProvisioningAvailable } from "./managed-paymaster.service.js";
import { conflict, notFound } from "../utils/errors.js";
import {
  createClientId,
  createClientSecret,
  hashSecret,
  secretLast4,
} from "../utils/crypto.js";
import { normalizeIdentifier, parseDomains } from "../utils/normalize.js";

function toDbAppType(appType: "react" | "react-native") {
  return appType === "react-native" ? AppType.REACT_NATIVE : AppType.REACT;
}

function fromDbAppType(appType: AppType) {
  return appType === AppType.REACT_NATIVE ? "react-native" : "react";
}

function auditAccount(accountId: string) {
  return {
    connect: { id: accountId },
  };
}

export async function createProject(
  accountId: string,
  input: {
    name: string;
    identifier?: string;
    appType: "react" | "react-native";
    domains?: string | string[];
    description?: string;
    ipAddress?: string;
    userAgent?: string;
  }
) {
  const baseIdentifier = normalizeIdentifier(input.name);
  const domains = parseDomains(input.domains);

  const clientId = createClientId();
  const secret = createClientSecret();
  const secretHash = await hashSecret(secret);

  return prisma.$transaction(async tx => {
    // Serialize identifier allocation within the workspace. The database's
    // (account_id, identifier) constraint is the final uniqueness boundary.
    await tx.$queryRaw`SELECT id FROM accounts WHERE id = ${accountId} FOR UPDATE`;
    const existing = await tx.project.findMany({ where: { accountId, identifier: { startsWith: baseIdentifier } }, select: { identifier: true } });
    const used = new Set(existing.map(row => row.identifier));
    let identifier = baseIdentifier;
    for (let suffix = 2; used.has(identifier); suffix++) identifier = `${baseIdentifier}-${suffix}`;
    const paymasterPublicKey = managedProvisioningAvailable()
      ? await provisionManagedPaymaster(identifier, clientId) : null;

    const project = await tx.project.create({
      data: {
        accountId,
        name: input.name.trim(),
        identifier,
        appType: toDbAppType(input.appType),
        description: input.description,
        domains: {
          create: domains.map((domain) => ({ domain })),
        },
        paymaster: paymasterPublicKey,
        credentials: {
          create: {
            clientId,
            secretHash,
            secretLast4: secretLast4(secret),
          },
        },
      },
      include: {
        domains: true,
        credentials: true,
      },
    });

    await tx.auditLog.create({
      data: {
        account: auditAccount(accountId),
        action: AuditAction.PROJECT_CREATED,
        metadata: {
          projectId: project.id,
          identifier,
        },
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
        paymaster: paymasterPublicKey,
      },
    });

    return { project, paymaster: paymasterPublicKey, clientSecret: secret };
  }, { maxWait: 10000, timeout: 15000 });
}

export async function listProjects(accountId: string) {
  return prisma.project.findMany({
    where: {
      accountId,
      status: { not: ProjectStatus.ARCHIVED },
    },
    include: {
      domains: true,
      credentials: {
        where: { status: ApiCredentialStatus.ACTIVE },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getProject(accountId: string, projectId: string) {
  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      accountId,
      status: { not: ProjectStatus.ARCHIVED },
    },
    include: {
      domains: true,
      credentials: {
        where: { status: ApiCredentialStatus.ACTIVE },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (!project) throw notFound("Project not found");

  return project;
}

export async function ensureManagedPaymaster(accountId: string, projectId: string) {
  return prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM projects WHERE id = ${projectId} AND account_id = ${accountId} FOR UPDATE`;
    const project = await tx.project.findFirst({ where: { id: projectId, accountId, status: ProjectStatus.LIVE },
      include: { domains: true, credentials: { where: { status: ApiCredentialStatus.ACTIVE }, orderBy: { createdAt: "desc" }, take: 1 } } });
    if (!project) throw notFound("Project not found");
    if (project.paymaster) return project;
    const credential = project.credentials[0];
    if (!credential) throw conflict("Active project credentials are required.");
    const paymaster = await provisionManagedPaymaster(project.identifier, credential.clientId);
    await tx.project.update({ where: { id: project.id }, data: { paymaster } });
    await tx.auditLog.create({ data: { account: auditAccount(accountId), action: AuditAction.PROJECT_UPDATED,
      metadata: { projectId, action: "managed-account-provisioned" } } });
    return { ...project, paymaster };
  }, { maxWait: 10000, timeout: 15000 });
}

export async function updateProject(
  accountId: string,
  projectId: string,
  input: {
    name?: string;
    identifier?: string;
    appType?: "react" | "react-native";
    domains?: string | string[];
    description?: string | null;
    ipAddress?: string;
    userAgent?: string;
  }
) {
  const current = await getProject(accountId, projectId);

  const data: Record<string, unknown> = {};

  if (input.name !== undefined) data.name = input.name.trim();
  if (input.description !== undefined) data.description = input.description;
  if (input.appType !== undefined) data.appType = toDbAppType(input.appType);
  if (input.identifier !== undefined && input.identifier !== current.identifier) {
    throw conflict("The project identifier is permanent. You can update the display name.");
  }

  const domains =
    input.domains === undefined ? undefined : parseDomains(input.domains);

  const project = await prisma.$transaction(async (tx) => {
    if (domains) {
      await tx.projectDomain.deleteMany({
        where: { projectId },
      });

      if (domains.length > 0) {
        await tx.projectDomain.createMany({
          data: domains.map((domain) => ({
            projectId,
            domain,
          })),
          skipDuplicates: true,
        });
      }
    }

    return tx.project.update({
      where: { id: projectId },
      data,
      include: {
        domains: true,
        credentials: {
          where: { status: ApiCredentialStatus.ACTIVE },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });
  });

  await prisma.auditLog.create({
    data: {
      account: auditAccount(accountId),
      action: AuditAction.PROJECT_UPDATED,
      metadata: { projectId },
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    },
  });

  return project;
}

export async function archiveProject(accountId: string, projectId: string) {
  await getProject(accountId, projectId);

  await prisma.project.update({
    where: { id: projectId },
    data: {
      status: ProjectStatus.ARCHIVED,
      archivedAt: new Date(),
    },
  });

  await prisma.auditLog.create({
    data: {
      account: auditAccount(accountId),
      action: AuditAction.PROJECT_ARCHIVED,
      metadata: { projectId },
    },
  });
}

export async function rotateSecret(accountId: string, projectId: string) {
  await getProject(accountId, projectId);

  const secret = createClientSecret();
  const secretHash = await hashSecret(secret);

  const credential = await prisma.$transaction(async (tx) => {
    const current = await tx.apiCredential.findFirst({
      where: {
        projectId,
        status: ApiCredentialStatus.ACTIVE,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!current) throw notFound("Active credential not found");

    return tx.apiCredential.update({
      where: { id: current.id },
      data: {
        secretHash,
        secretLast4: secretLast4(secret),
      },
    });
  });

  await prisma.auditLog.create({
    data: {
      account: auditAccount(accountId),
      action: AuditAction.SECRET_ROTATED,
      metadata: { projectId },
    },
  });

  return {
    clientId: credential.clientId,
    clientSecret: secret,
    secretLast4: credential.secretLast4,
  };
}

export async function rotateKeys(accountId: string, projectId: string) {
  await getProject(accountId, projectId);

  const clientId = createClientId();
  const secret = createClientSecret();
  const secretHash = await hashSecret(secret);

  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM projects WHERE id = ${projectId} FOR UPDATE`;
    if (await tx.projectTenant.count({ where: { projectId } })) {
      throw conflict("This project has domain bindings. Rotate its secret instead to preserve the client identity.");
    }
    await tx.apiCredential.updateMany({
      where: {
        projectId,
        status: ApiCredentialStatus.ACTIVE,
      },
      data: {
        status: ApiCredentialStatus.REVOKED,
        revokedAt: new Date(),
      },
    });

    await tx.apiCredential.create({
      data: {
        projectId,
        clientId,
        secretHash,
        secretLast4: secretLast4(secret),
      },
    });
  });

  await prisma.auditLog.create({
    data: {
      account: auditAccount(accountId),
      action: AuditAction.KEYS_ROTATED,
      metadata: { projectId },
    },
  });

  return {
    clientId,
    clientSecret: secret,
    secretLast4: secretLast4(secret),
  };
}

type ProjectWithRelations = Project & {
  domains: ProjectDomain[];
  credentials: ApiCredential[];
};

export function serializeProject(project: ProjectWithRelations) {
  const credential = project.credentials[0];

  return {
    id: project.id,
    name: project.name,
    identifier: project.identifier,
    appType: fromDbAppType(project.appType),
    status: project.status.toLowerCase(),
    networks: project.tenantNetworks,
    description: project.description ?? "",
    domains: project.domains.map((d: ProjectDomain) => d.domain).join(", "),
    domainList: project.domains.map((d: ProjectDomain) => d.domain),
    clientId: credential?.clientId ?? null,
    secretLast4: credential?.secretLast4 ?? null,
    paymaster: project.paymaster ?? null,
    managedProvisioningAvailable: managedProvisioningAvailable(),
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}
