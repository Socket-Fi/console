import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { createApp } from "../dist/src/app.js";
import { prisma } from "../dist/src/config/prisma.js";

test("local console: real email login and persistent tenant lifecycle", async t => {
  assert.equal(process.env.LOCAL_SANDBOX, "true", "Use scripts/local-console.py test");
  assert.ok(new URL(process.env.DATABASE_URL).pathname.startsWith("/socketfi_console_local"));
  const server = createApp().listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  t.after(async () => { await new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }); await prisma.$disconnect(); });
  const base = `http://127.0.0.1:${server.address().port}/api/v1`;
  async function call(path, body, token, method = body === undefined ? "GET" : "POST", status = 200) {
    const response = await fetch(base + path, { method,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    assert.equal(response.status, status, `${method} ${path}`);
    const envelope = await response.json().catch(() => null);
    return envelope?.data;
  }
  async function login() {
    const email = `console-${randomUUID()}@example.test`;
    await call("/auth/send-otp", { email });
    const messages = await (await fetch("http://127.0.0.1:8027/api/v1/messages")).json();
    const message = messages.messages.find(item => item.To.some(recipient => recipient.Address === email));
    assert.ok(message, "Verification email captured locally");
    const content = await (await fetch(`http://127.0.0.1:8027/api/v1/message/${message.ID}`)).json();
    const otp = content.Text.match(/verification code is: (\d{6})/)[1];
    const session = await call("/auth/verify-otp", { email, otp });
    await call("/auth/verify-otp", { email, otp }, undefined, "POST", 400);
    await call("/auth/register", { fullName: "Local test developer", companyName: "Example" }, session.accessToken);
    return session;
  }
  let owner, other, project, tenant;
  const policy = { network: "TESTNET", rpId: "example.com", origins: ["https://app.example.com"],
    authority: "GA2GUXDROYLCJSJXL5B5CN3Q4YPYFROPVG57WEERKL5CVRYOCNU74QV6" };
  await t.test("email delivery, one-time login and project creation", async () => {
    owner = await login(); other = await login();
    const result = await call("/projects", { name: "Local acceptance" }, owner.accessToken, "POST", 201);
    project = result.project;
    assert.ok(project.id);
    assert.equal(project.identifier, "local-acceptance");
    assert.ok(!project.paymasterPublicKey && !result.paymaster?.publicKey, "No live paymaster was created");
    assert.equal((await call("/projects", undefined, owner.accessToken)).projects.length, 1);
  });
  await t.test("OTP establishes a renewable session; rotation is single-use and logout revokes it", async () => {
    const session = await login();
    assert.ok((await call("/auth/me", undefined, session.accessToken)).account.id);
    const attempts = await Promise.all([1, 2].map(() => fetch(base + "/auth/refresh", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    })));
    assert.deepEqual(attempts.map(r => r.status).sort(), [200, 401]);
    const rotated = (await attempts.find(r => r.status === 200).json()).data;
    assert.ok((await call("/auth/me", undefined, rotated.accessToken)).account.id);
    await call("/auth/refresh", { refreshToken: session.refreshToken }, undefined, "POST", 401);
    await call("/auth/logout", { refreshToken: rotated.refreshToken }, undefined, "POST", 204);
    await call("/auth/refresh", { refreshToken: rotated.refreshToken }, undefined, "POST", 401);
  });
  await t.test("legacy platform metadata does not determine authentication configuration", async () => {
    const legacy = await call("/projects", { name: "Existing mobile metadata", appType: "react-native" }, other.accessToken, "POST", 201);
    const before = await call(`/projects/${legacy.project.id}/tenants`, undefined, other.accessToken);
    assert.deepEqual(before.networks, ["TESTNET"]);
    const renamed = await call(`/projects/${legacy.project.id}`, { name: "Shared web and mobile project" }, other.accessToken, "PATCH");
    assert.equal(renamed.project.appType, "react-native", "Omitting metadata must preserve existing records");
    assert.equal(renamed.project.clientId, legacy.project.clientId);
    const tenant = await call(`/projects/${legacy.project.id}/tenants`, policy, other.accessToken);
    assert.deepEqual(tenant.config, policy);
    assert.equal(tenant.state.status, "pending_domain");
  });
  const path = () => `/projects/${project.id}`;
  await t.test("tenant ownership and network authorization", async () => {
    await call(path() + "/tenants", undefined, undefined, "GET", 401);
    await call(path() + "/tenants", undefined, other.accessToken, "GET", 404);
    await call(path() + "/tenants", { ...policy, network: "PUBLIC" }, owner.accessToken, "POST", 403);
    await call(path() + "/tenants", { ...policy, origins: ["https://unrelated.example.org"] }, owner.accessToken, "POST", 400);
    await call(path() + "/tenants", { ...policy, origins: ["not a URL"] }, owner.accessToken, "POST", 400);
    await call(path() + "/tenants", { ...policy, clientId: "forged" }, owner.accessToken, "POST", 400);
  });
  await t.test("durable creation and idempotent resume", async () => {
    tenant = await call(path() + "/tenants", policy, owner.accessToken);
    assert.equal(tenant.state.status, "pending_domain");
    const resumed = await call(path() + "/tenants", policy, owner.accessToken);
    assert.equal(resumed.id, tenant.id);
    assert.equal((await call(path() + "/tenants", undefined, owner.accessToken)).tenants.length, 1);
    await call(path() + "/tenants", { ...policy, rpId: "another.com", origins: ["https://another.com"] }, owner.accessToken, "POST", 409);
  });
  await t.test("expired proof is rejected and can be renewed", async () => {
    const stored = await prisma.projectTenant.findUniqueOrThrow({ where: { id: tenant.id } });
    await prisma.projectTenant.update({ where: { id: tenant.id }, data: { state: { ...stored.state, dns: { ...stored.state.dns, expiresAt: 1 } } } });
    await call(path() + `/tenants/${tenant.id}/verify`, {}, owner.accessToken, "POST", 409);
    const resumed = await call(path() + `/tenants/${tenant.id}/resume`, {}, owner.accessToken);
    assert.ok(resumed.state.dns.expiresAt > Date.now());
    assert.notEqual(resumed.state.dns.value, stored.state.dns.value);
  });
  await t.test("Testnet activation requires verified domain and remains explicitly simulated", async () => {
    await call(path() + `/tenants/${tenant.id}/activate`, {}, owner.accessToken, "POST", 409);
    await call(path() + `/tenants/${tenant.id}/verify`, {}, other.accessToken, "POST", 404);
    assert.equal((await call(path() + `/tenants/${tenant.id}/verify`, {}, owner.accessToken)).state.status, "verified");
    const active = await call(path() + `/tenants/${tenant.id}/activate`, {}, owner.accessToken);
    assert.equal(active.state.status, "active"); assert.equal(active.sandbox, true); assert.equal(active.state.transactionHash, null);
    assert.equal((await call(path() + `/tenants/${tenant.id}/refresh`, {}, owner.accessToken)).state.status, "active");
    await call(path() + `/tenants/${tenant.id}/toString`, {}, owner.accessToken, "POST", 404);
  });
  await t.test("full credential rotation cannot strand a tenant; secret rotation preserves identity", async () => {
    await call(path() + "/credentials/rotate-keys", {}, owner.accessToken, "POST", 409);
    const rotated = await call(path() + "/credentials/rotate-secret", {}, owner.accessToken);
    assert.equal(rotated.clientId, project.clientId);
    assert.equal((await call(path() + "/tenants", undefined, owner.accessToken)).tenants[0].id, tenant.id);
  });
  await t.test("production request and approval remain separate from domain verification", async () => {
    let result = await call(path() + "/production-access", {}, owner.accessToken);
    assert.equal(result.productionRequest.status, "pending"); assert.deepEqual(result.networks, ["TESTNET"]);
    await call(path() + "/production-access/simulate", {}, other.accessToken, "POST", 404);
    result = await call(path() + "/production-access/simulate", {}, owner.accessToken);
    assert.ok(result.networks.includes("PUBLIC"));
    const production = await call(path() + "/tenants", { ...policy, network: "PUBLIC" }, owner.accessToken);
    await call(path() + `/tenants/${production.id}/activate`, {}, owner.accessToken, "POST", 409);
    assert.equal((await call(path() + `/tenants/${production.id}/verify`, {}, owner.accessToken)).state.status, "pending_review");
    assert.equal((await call(path() + `/tenants/${production.id}/simulate-approval`, {}, owner.accessToken)).state.status, "active");
    assert.equal((await call(path() + "/tenants", undefined, owner.accessToken)).tenants.length, 2);
  });
  await t.test("sandbox refuses a production runtime", async () => {
    const result = spawnSync(process.execPath, ["dist/src/server.js"], { env: { ...process.env, NODE_ENV: "production" }, encoding: "utf8", timeout: 5000 });
    assert.notEqual(result.status, 0);
    assert.ok(result.stderr.includes("Local sandbox requires"));
  });
  await t.test("allowed local CORS works; unrelated web origins are rejected", async () => {
    const allowed = await fetch(base + "/environment", { headers: { Origin: "http://127.0.0.1:5177" } });
    assert.equal(allowed.headers.get("access-control-allow-origin"), "http://127.0.0.1:5177");
    const denied = await fetch(base + "/environment", { headers: { Origin: "https://unrelated.example.org" } });
    assert.equal(denied.status, 403);
  });
});
