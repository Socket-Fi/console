import crypto from "node:crypto";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { badRequest } from "../utils/errors.js";

const MAX_ATTEMPTS = 5;

function parseMinutes(value: string): number {
  const match = value.match(/^(\d+)([smhd])$/);
  if (!match) return 5;
  const amount = Number(match[1]);
  const unit = match[2]!;
  const multipliers: Record<string, number> = { s: 1 / 60, m: 1, h: 60, d: 1440 };
  return amount * (multipliers[unit] ?? 1);
}

export function generateOtp(): string {
  return crypto.randomInt(100_000, 1_000_000).toString();
}

export async function storeOtp(email: string, code: string): Promise<void> {
  const ttlMs = parseMinutes(env.OTP_EXPIRES_IN) * 60 * 1000;
  const codeHash = crypto.createHash("sha256").update(code).digest("hex");

  await prisma.$transaction([
    prisma.otpCode.deleteMany({ where: { email } }),
    prisma.otpCode.create({
      data: { email, codeHash, expiresAt: new Date(Date.now() + ttlMs) },
    }),
  ]);
}

export async function verifyOtp(email: string, code: string): Promise<void> {
  const entry = await prisma.otpCode.findFirst({ where: { email } });

  if (!entry) throw badRequest("No OTP requested for this email. Request a new one.");

  if (Date.now() > entry.expiresAt.getTime()) {
    await prisma.otpCode.delete({ where: { id: entry.id } });
    throw badRequest("OTP has expired. Request a new one.");
  }

  if (entry.attempts >= MAX_ATTEMPTS) {
    await prisma.otpCode.delete({ where: { id: entry.id } });
    throw badRequest("Too many failed attempts. Request a new OTP.");
  }

  const hash = crypto.createHash("sha256").update(code).digest("hex");
  if (hash !== entry.codeHash) {
    await prisma.otpCode.update({
      where: { id: entry.id },
      data: { attempts: { increment: 1 } },
    });
    throw badRequest("Invalid OTP code.");
  }

  await prisma.otpCode.delete({ where: { id: entry.id } });
}

export async function deleteOtp(email: string): Promise<void> {
  await prisma.otpCode.deleteMany({ where: { email } });
}
