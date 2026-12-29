import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { prisma } from "../dist/src/config/prisma.js";
import { createProject, ensureManagedPaymaster } from "../dist/src/services/project.service.js";
import { provisionManagedPaymaster } from "../dist/src/services/managed-paymaster.service.js";

const address = "GA2GUXDROYLCJSJXL5B5CN3Q4YPYFROPVG57WEERKL5CVRYOCNU74QV6";
test("automatic creation and existing-project repair preserve credentials and enforce ownership", async t => {
  assert.equal(new URL(process.env.DATABASE_URL).hostname, "127.0.0.1");
  assert.equal(process.env.PAYMASTER_PROVISIONING_ENABLED, "true");
  const original = globalThis.fetch; let calls = 0, fail = false;
  globalThis.fetch = async (url, options) => {
    assert.equal(new URL(url).origin, "https://127.0.0.1:6062");
    assert.ok(options.headers["x-socketfi-control-plane-key"]);
    assert.equal(options.redirect, "error");
    const input = JSON.parse(options.body);
    assert.deepEqual(Object.keys(input).sort(), ["clientId", "projectId"]);
    calls++; if (fail) throw new Error("private-upstream-detail");
    return new Response(JSON.stringify({ success: true, paymaster: { ...input, publicKey: address, status: "active" } }), { status: 201 });
  };
  t.after(async () => { globalThis.fetch = original; await prisma.$disconnect(); });
  const owner = await prisma.account.create({ data: { email: `managed-${randomUUID()}@example.test` } });
  const result = await createProject(owner.id, { name: "Managed fixture", appType: "react" });
  assert.equal(result.paymaster, address); assert.equal(calls, 1);
  const before = result.project.credentials[0];
  await prisma.project.update({ where: { id: result.project.id }, data: { paymaster: null } });
  await assert.rejects(ensureManagedPaymaster("foreign-owner", result.project.id), e => e.statusCode === 404);
  assert.equal(calls, 1);
  fail = true;
  await assert.rejects(ensureManagedPaymaster(owner.id, result.project.id), e => e.statusCode === 503 && !e.message.includes("private-upstream-detail"));
  assert.equal((await prisma.project.findUnique({ where: { id: result.project.id } })).paymaster, null);
  fail = false; const beforeRepair = calls;
  const [first, second] = await Promise.all([ensureManagedPaymaster(owner.id, result.project.id), ensureManagedPaymaster(owner.id, result.project.id)]);
  assert.equal(first.paymaster, address); assert.equal(second.paymaster, address); assert.equal(calls, beforeRepair + 1);
  assert.equal(first.credentials[0].clientId, before.clientId); assert.equal(first.credentials[0].secretHash, before.secretHash);
  await prisma.project.update({ where: { id: result.project.id }, data: { status: "ARCHIVED" } });
  await assert.rejects(ensureManagedPaymaster(owner.id, result.project.id), e => e.statusCode === 404);
});

test("mismatched, paused and malformed upstream accounts never become managed authorities", async t => {
  const original = globalThis.fetch; t.after(() => { globalThis.fetch = original; });
  for (const patch of [{ clientId: "other-client" }, { projectId: "other-project" }, { status: "paused" }, { publicKey: "invalid" }]) {
    globalThis.fetch = async () => new Response(JSON.stringify({ success: true, paymaster: { projectId: "project", clientId: "client", status: "active", publicKey: address, ...patch } }));
    await assert.rejects(provisionManagedPaymaster("project", "client"), e => e.statusCode === 503);
  }
});
