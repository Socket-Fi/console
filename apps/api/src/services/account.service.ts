import { AuditAction } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { unauthorized } from "../utils/errors.js";
import { createRefreshToken, signAccessToken } from "./token.service.js";
import { generateOtp, storeOtp, verifyOtp } from "./otp.service.js";
import { sendOtpEmail } from "./email.service.js";

export async function sendOtp(input: {
  email: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  let account = await prisma.account.findUnique({
    where: { email: input.email },
  });

  if (!account) {
    account = await prisma.account.create({
      data: { email: input.email },
    });

    await prisma.auditLog.create({
      data: {
        accountId: account.id,
        action: AuditAction.ACCOUNT_CREATED,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
      },
    });
  }

  const otp = generateOtp();

  await storeOtp(input.email, otp);
  await sendOtpEmail(input.email, otp);

  return account;
}

export async function verifyAccountOtp(input: {
  email: string;
  otp: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  await verifyOtp(input.email, input.otp);

  const account = await prisma.account.findUnique({
    where: { email: input.email },
    include: { profile: true },
  });

  if (!account || account.status !== "ACTIVE")
    throw unauthorized("Account not found or inactive");

  await prisma.account.update({
    where: { id: account.id },
    data: { lastLoginAt: new Date() },
  });

  await prisma.auditLog.create({
    data: {
      accountId: account.id,
      action: AuditAction.LOGIN,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    },
  });

  const accessToken = signAccessToken({
    sub: account.id,
    email: account.email,
  });
  const refreshToken = await createRefreshToken({
    accountId: account.id,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return { account, accessToken, refreshToken };
}

export async function resendOtp(input: { email: string }) {
  const account = await prisma.account.findUnique({
    where: { email: input.email },
  });

  if (!account)
    throw unauthorized("Account not found. Request a new OTP first.");

  const otp = generateOtp();
  await storeOtp(input.email, otp);
  await sendOtpEmail(input.email, otp);
}

export async function completeOnboarding(input: {
  accountId: string;
  fullName?: string;
  companyName?: string;
  description?: string;
}) {
  const account = await prisma.account.update({
    where: { id: input.accountId },
    data: {
      onboardingComplete: true,
      profile: {
        upsert: {
          create: {
            fullName: input.fullName,
            companyName: input.companyName,
            description: input.description,
          },
          update: {
            fullName: input.fullName,
            companyName: input.companyName,
            description: input.description,
          },
        },
      },
    },
    include: { profile: true },
  });

  return { account };
}

export function serializeAccount(account: {
  id: string;
  email: string;
  status: string;
  onboardingComplete: boolean;
  createdAt: Date;
  updatedAt: Date;
  profile?: {
    fullName: string | null;
    companyName: string | null;
    description: string | null;
  } | null;
}) {
  return {
    id: account.id,
    email: account.email,
    status: account.status,
    onboardingComplete: account.onboardingComplete,
    fullName: account.profile?.fullName ?? null,
    companyName: account.profile?.companyName ?? null,
    description: account.profile?.description ?? null,
    createdAt: account.createdAt,
    updatedAt: account.updatedAt,
  };
}
