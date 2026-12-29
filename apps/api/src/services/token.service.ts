import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { sha256, randomPublicId } from "../utils/crypto.js";

export type AccessTokenPayload = {
  sub: string;
  email: string;
};

function parseExpiresInToDate(value: string) {
  const match = value.match(/^(\d+)([smhd])$/);
  if (!match) {
    const date = new Date();
    date.setDate(date.getDate() + 30);
    return date;
  }

  const amount = Number(match[1]);
  const unit = match[2];
  const ms =
    unit === "s"
      ? amount * 1000
      : unit === "m"
      ? amount * 60 * 1000
      : unit === "h"
      ? amount * 60 * 60 * 1000
      : amount * 24 * 60 * 60 * 1000;

  return new Date(Date.now() + ms);
}

export function signAccessToken(payload: AccessTokenPayload) {
  const options: SignOptions = { expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions["expiresIn"] };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, options);
}

export async function createRefreshToken(input: {
  accountId: string;
  userAgent?: string;
  ipAddress?: string;
}) {
  const token = randomPublicId("sf_refresh");
  const tokenHash = sha256(token);

  await prisma.refreshToken.create({
    data: {
      accountId: input.accountId,
      tokenHash,
      userAgent: input.userAgent,
      ipAddress: input.ipAddress,
      expiresAt: parseExpiresInToDate(env.JWT_REFRESH_EXPIRES_IN),
    },
  });

  return token;
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
}

export async function rotateRefreshToken(input: {
  refreshToken: string;
  userAgent?: string;
  ipAddress?: string;
}) {
  const tokenHash = sha256(input.refreshToken);
  return prisma.$transaction(async tx => {
    const stored = await tx.refreshToken.findUnique({ where: { tokenHash }, include: { account: true } });
    if (!stored || stored.revokedAt || stored.expiresAt <= new Date() || stored.account.status !== "ACTIVE") return null;
    // Only one concurrent request may consume this refresh token.
    const consumed = await tx.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null, expiresAt: { gt: new Date() } },
      data: { revokedAt: new Date() },
    });
    if (consumed.count !== 1) return null;
    const refreshToken = randomPublicId("sf_refresh");
    await tx.refreshToken.create({ data: {
      accountId: stored.account.id, tokenHash: sha256(refreshToken),
      userAgent: input.userAgent, ipAddress: input.ipAddress,
      expiresAt: parseExpiresInToDate(env.JWT_REFRESH_EXPIRES_IN),
    } });
    const accessToken = signAccessToken({ sub: stored.account.id, email: stored.account.email });
    return { account: stored.account, accessToken, refreshToken };
  });
}

export async function revokeRefreshToken(refreshToken: string) {
  const tokenHash = sha256(refreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
