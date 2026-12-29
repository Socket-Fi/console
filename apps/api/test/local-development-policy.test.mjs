import test from "node:test";
import assert from "node:assert/strict";
import { policySchema, requestTenant } from "../dist/src/services/tenant-console.service.js";

test("console localhost policy is explicit, port-specific and TESTNET-only", () => {
  const policy = { network: "TESTNET", rpId: "localhost", origins: ["http://localhost:3000"],
    authority: "GA2GUXDROYLCJSJXL5B5CN3Q4YPYFROPVG57WEERKL5CVRYOCNU74QV6", localDevelopment: true };
  assert.deepEqual(policySchema.parse(policy), policy);
  for (const change of [{ network: "PUBLIC" }, { localDevelopment: false }, { localDevelopment: "true" }, { rpId: "example.com" }]) {
    assert.equal(policySchema.safeParse({ ...policy, ...change }).success, false);
  }
  for (const origin of ["http://localhost:0", "http://localhost:65536", "http://localhost:80", "http://localhost:03000", "http://127.0.0.1:3000", "http://[::1]:3000", "http://app.localhost:3000", "http://localhost.evil.com", "http://localhost.:3000", "http://user@localhost:3000", "http://localhost:3000/path", "http://localhost:3000/", "http://localhost:3000?x=1", "http://localhost:3000#x", "ftp://localhost:3000"]) {
    assert.equal(policySchema.safeParse({ ...policy, origins: [origin] }).success, false, origin);
  }
  for (const network of ["TESTNET", "PUBLIC"]) {
    const domain = { network, rpId: "example.com", origins: ["https://example.com"], authority: policy.authority };
    assert.deepEqual(policySchema.parse({ ...domain, localDevelopment: false }), domain);
    assert.equal(policySchema.safeParse({ ...domain, origins: ["http://example.com"] }).success, false);
  }
});


test("domain form errors identify the invalid field before any database or chain action", async () => {
  const policy = { network: "TESTNET", rpId: "example.com", origins: ["https://example.com"],
    authority: "GA2GUXDROYLCJSJXL5B5CN3Q4YPYFROPVG57WEERKL5CVRYOCNU74QV6" };
  for (const [patch, expected] of [
    [{ rpId: "https://example.com" }, /^Passkey domain:/],
    [{ origins: ["example.com"] }, /^Allowed website origins:/],
    [{ origins: ["https://example.com/"] }, /^Allowed website origins:/],
    [{ origins: ["http://example.com"] }, /^Allowed website origins:/],
    [{ origins: ["https://unrelated.example.org"] }, /^Allowed website origins:/],
    [{ authority: "G..." }, /^Deployment authority:/],
    [{ authority: "example.com" }, /^Deployment authority:/],
    [{ network: "OTHER" }, /^Select Testnet/],
    [{ localDevelopment: true }, /^Local development requires Testnet/],
  ]) {
    await assert.rejects(requestTenant("fixture-account", "fixture-project", { ...policy, ...patch }), error => {
      assert.equal(error.statusCode, 400);
      assert.match(error.message, expected);
      assert.ok(error.details.fieldErrors);
      return true;
    });
  }
});
