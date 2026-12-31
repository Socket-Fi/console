import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createApp } from "../dist/src/app.js";

test("direct console rejects malformed/oversized JSON and does not trust forwarded IPs", async t => {
  const app = createApp();
  assert.equal(app.get("trust proxy"), false);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}/api/v1/auth/send-otp`;
  const malformed = await fetch(url, { method:"POST", headers:{"content-type":"application/json"}, body:"{" });
  assert.equal(malformed.status, 400);
  assert.equal((await malformed.json()).error.code, "invalid_request");
  const oversized = await fetch(url, { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({email:"x".repeat(1100000)}) });
  assert.equal(oversized.status, 413);
  assert.equal((await oversized.json()).error.code, "invalid_request");
});


test("analytics rejects unauthenticated callers before database or core access", async t => {
  const server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening"); t.after(() => new Promise(resolve => server.close(resolve)));
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/v1/projects/foreign/analytics?network=TESTNET&days=7`);
  assert.equal(response.status, 401);
});
