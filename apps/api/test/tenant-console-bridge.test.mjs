import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { prisma } from "../dist/src/config/prisma.js";
import { requestTenant, tenantAction, requestProduction } from "../dist/src/services/tenant-console.service.js";

test("real-mode console bridge preserves pending outcomes and validates upstream responses", async t => {
  assert.equal(process.env.LOCAL_SANDBOX, "false");
  assert.ok(new URL(process.env.DATABASE_URL).pathname.startsWith("/socketfi_console_local"));
  const account = await prisma.account.create({ data: { email: `bridge-${randomUUID()}@example.test` } });
  const project = await prisma.project.create({ data: { accountId: account.id, name: "Bridge fixture", identifier: randomUUID(), credentials: {
    create: { clientId: `bridge-${randomUUID()}`, secretHash: "unused-test-hash", secretLast4: "test" },
  } }, include: { credentials: true } });
  const policy = { network: "TESTNET", rpId: "example.com", origins: ["https://app.example.com"], authority: "GA2GUXDROYLCJSJXL5B5CN3Q4YPYFROPVG57WEERKL5CVRYOCNU74QV6" };
  let responseMode = "timeout";
  let requestPath = "";
  const nativeFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    requestPath = new URL(url).pathname;
    assert.equal(new URL(url).origin, "https://api.socket.fi");
    assert.ok(options.headers["x-socketfi-control-plane-key"] === process.env.SOCKETFI_PROJECT_CONTROL_PLANE_KEY);
    assert.equal(options.redirect, "error");
    assert.ok(requestPath.includes(`/projects/${project.credentials[0].clientId}/`));
    if (responseMode === "timeout") throw new Error("synthetic timeout");
    const state = { id: "a".repeat(64), network: "TESTNET", config: policy, revision: 1,
      status: responseMode === "active" ? "active" : "submitted", transactionHash: "b".repeat(64) };
    if (responseMode === "wrong-network") state.network = "PUBLIC";
    if (responseMode === "wrong-id") state.id = "c".repeat(64);
    if (responseMode === "wrong-policy") state.config = { ...policy, authority: "G" + "A".repeat(55) };
    return new Response(JSON.stringify({ success: true, data: state }), { status: 200 });
  };
  t.after(async () => { globalThis.fetch = nativeFetch; await prisma.$disconnect(); });
  await assert.rejects(requestTenant(account.id, project.id, policy), error => error.code === "outcome_unknown");
  const row = await prisma.projectTenant.findUniqueOrThrow({ where: { projectId_network: { projectId: project.id, network: "TESTNET" } } });
  assert.equal(row.state, null, "Unknown outcome stays resumable, not active");
  responseMode = "submitted";
  const resumed = await tenantAction(account.id, project.id, row.id, "resume");
  assert.equal(resumed.state.status, "submitted"); assert.equal(resumed.sandbox, false);
  for (const mode of ["wrong-network", "wrong-id", "wrong-policy"]) {
    responseMode = mode;
    await assert.rejects(tenantAction(account.id, project.id, row.id, "refresh"), error => ["tenant_mismatch", "policy_changed"].includes(error.code));
    assert.equal((await prisma.projectTenant.findUniqueOrThrow({ where: { id: row.id } })).state.status, "submitted");
  }
  responseMode = "active";
  assert.equal((await tenantAction(account.id, project.id, row.id, "refresh")).state.status, "active");
  assert.ok(requestPath.endsWith("/refresh"));
  await assert.rejects(tenantAction(account.id, project.id, row.id, "simulate-approval"), error => error.statusCode === 404);
  await assert.rejects(requestProduction(account.id, project.id, true), error => error.statusCode === 404);

  const localProject = await prisma.project.create({ data: { accountId: account.id, name: "Localhost bridge fixture", identifier: randomUUID(), credentials: {
    create: { clientId: `local-${randomUUID()}`, secretHash: "unused-test-hash", secretLast4: "test" },
  } } });
  const local = { network: "TESTNET", rpId: "localhost", origins: ["http://localhost:3000"], authority: policy.authority, localDevelopment: true };
  let upstreamCalls = 0;
  globalThis.fetch = async (_url, options) => {
    upstreamCalls++;
    assert.deepEqual(JSON.parse(options.body), local, "Explicit local mode is forwarded unchanged");
    return new Response(JSON.stringify({ success: true, data: { id: "d".repeat(64), network: "TESTNET", config: local, revision: 0, status: "verified", transactionHash: null, verificationMethod: "local-development" } }));
  };
  const saved = await requestTenant(account.id, localProject.id, local);
  assert.equal(saved.state.status, "verified");
  assert.equal(saved.state.dns, undefined);
  assert.equal(saved.state.verificationMethod, "local-development");
  await assert.rejects(requestTenant(account.id, localProject.id, { ...local, network: "PUBLIC" }), error => error.statusCode === 400);
  assert.equal(upstreamCalls, 1, "Rejected PUBLIC localhost never reaches the core API");
});
