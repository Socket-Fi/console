import argon2 from "argon2";
import { customAlphabet } from "nanoid";
import crypto from "node:crypto";

const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
const nanoid = customAlphabet(alphabet, 28);

export function randomPublicId(prefix: string) {
  return `${prefix}_${nanoid()}`;
}

export function createClientSecret() {
  return randomPublicId("sf_secret_live");
}

export function createClientId() {
  return randomPublicId("sf_client_live");
}

export async function hashSecret(secret: string) {
  return argon2.hash(secret, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
}

export async function verifySecret(hash: string, secret: string) {
  return argon2.verify(hash, secret);
}

export function sha256(value: string) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function secretLast4(secret: string) {
  return secret.slice(-4);
}
