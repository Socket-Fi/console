import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { prisma } from "../dist/src/config/prisma.js";
import { createProject } from "../dist/src/services/project.service.js";
import { requestTenant, requestProduction, listTenants } from "../dist/src/services/tenant-console.service.js";
import { sendOtpEmail } from "../dist/src/services/email.service.js";
import { generateOtp } from "../dist/src/services/otp.service.js";

test("real TESTNET console forbids production and external paymaster creation", async t => {
  assert.equal(process.env.LOCAL_SANDBOX, "false");
  assert.equal(process.env.CONSOLE_NETWORKS, "TESTNET");
  assert.equal(process.env.PAYMASTER_PROVISIONING_ENABLED, "false");
  assert.ok(new URL(process.env.DATABASE_URL).pathname.startsWith("/socketfi_console_local"));
  let calls = 0;
  const original = globalThis.fetch;
  globalThis.fetch = async () => { calls++; throw new Error("Unexpected external call"); };
  t.after(async () => { globalThis.fetch = original; await prisma.$disconnect(); });
  const account = await prisma.account.create({ data: { email: `real-testnet-${randomUUID()}@example.test` } });
  const result = await createProject(account.id, { name: "Real Testnet fixture", appType: "react" });
  assert.equal(result.paymaster, null);
  assert.equal(calls, 0, "Local TESTNET setup never provisions a paymaster through production API");
  // Even an existing project marked PUBLIC cannot exceed this runtime's scope.
  await prisma.project.update({ where: { id: result.project.id }, data: { tenantNetworks: ["TESTNET", "PUBLIC"] } });
  const list = await listTenants(account.id, result.project.id);
  assert.equal(list.sandbox, false);
  assert.deepEqual(list.networks, ["TESTNET"]);
  assert.deepEqual(list.availableNetworks, ["TESTNET"]);
  await assert.rejects(requestProduction(account.id, result.project.id), e => e.statusCode === 403);
  await assert.rejects(requestTenant(account.id, result.project.id, {
    network: "PUBLIC", rpId: "example.com", origins: ["https://example.com"],
    authority: "GA2GUXDROYLCJSJXL5B5CN3Q4YPYFROPVG57WEERKL5CVRYOCNU74QV6",
  }), e => e.statusCode === 403);
  assert.equal(calls, 0, "Blocked networks never reach the upstream service");
  assert.equal(process.env.LOCAL_EMAIL_CAPTURE, "true");
  const email = `capture-${randomUUID()}@example.test`;
  await sendOtpEmail(email, generateOtp());
  const messages = await (await original("http://127.0.0.1:8027/api/v1/messages")).json();
  assert.ok(messages.messages.some(message => message.To.some(to => to.Address === email)), "Real-Testnet login email stays in local capture");
});
