import test from "node:test";
import assert from "node:assert/strict";
import { createTenantProjectAuth, serviceKeyMatches } from "../dist/src/services/tenant-project-auth.service.js";
import { hashSecret, verifySecret } from "../dist/src/utils/crypto.js";

test("console remains authoritative for networks, credential rotation and project/account revocation", async () => {
  const row = { clientId: "test-project", status: "ACTIVE", secretHash: await hashSecret("synthetic-first-secret"),
    project: { name: "Test app", status: "LIVE", tenantNetworks: ["TESTNET"], account: { status: "ACTIVE" } } };
  const auth = createTenantProjectAuth({ lookup: async id => id === row.clientId ? row : null, verify: verifySecret });
  assert.deepEqual((await auth.authenticate(row.clientId, "synthetic-first-secret")).networks, ["TESTNET"]);
  assert.equal((await auth.authenticate(row.clientId, "synthetic-first-secret")).name, "Test app");
  assert.equal(await auth.authenticate(row.clientId, "wrong"), null);
  row.secretHash = await hashSecret("synthetic-second-secret");
  assert.equal(await auth.authenticate(row.clientId, "synthetic-first-secret"), null);
  assert.ok(await auth.authenticate(row.clientId, "synthetic-second-secret"));
  row.project.tenantNetworks = ["TESTNET", "PUBLIC"];
  assert.deepEqual((await auth.lookup(row.clientId)).networks, ["TESTNET", "PUBLIC"]);
  row.project.status = "ARCHIVED"; assert.equal(await auth.lookup(row.clientId), null);
  row.project.status = "LIVE"; row.project.account.status = "SUSPENDED"; assert.equal(await auth.lookup(row.clientId), null);
  row.project.account.status = "ACTIVE"; row.status = "REVOKED"; assert.equal(await auth.lookup(row.clientId), null);
  row.status = "ACTIVE"; row.project.tenantNetworks = ["MAINNET"]; assert.equal(await auth.lookup(row.clientId), null);
});
test("internal service credentials are distinct from developer or administrator credentials", () => {
  const key = "synthetic-service-credential-for-testing";
  assert.equal(serviceKeyMatches(key, key), true);
  assert.equal(serviceKeyMatches("developer-secret", key), false);
  assert.equal(serviceKeyMatches(undefined, key), false);
  assert.equal(serviceKeyMatches(key, undefined), false);
});
