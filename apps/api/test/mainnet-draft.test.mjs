// Storage and network boundary checks. All persistence and outbound calls are intercepted.
import test from "node:test";
import assert from "node:assert/strict";
import { prisma } from "../dist/src/config/prisma.js";
import { env } from "../dist/src/config/env.js";
import { saveProductionDraft, requestTenant, requestProduction, verifyProductionDomain } from "../dist/src/services/tenant-console.service.js";
const policy = { network: "PUBLIC", rpId: "example.test", origins: ["https://app.example.test"], authority: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF" };
function fixture(t) {
  let row = null, productionRequest = null;
  const project = { id: "project", accountId: "owner", status: "LIVE", credentials: [{clientId: "fixture-client"}], tenantNetworks: ["TESTNET"], productionRequest: null };
  const lookup = async ({where}) => where.id === project.id && where.accountId === project.accountId && project.status === "LIVE" ? {...project, productionRequest} : null;
  // Prisma model delegates are proxies, so replace their methods directly.
  const intercept = (object, key, fn) => { const original = object[key]; object[key] = fn; t.after(() => { object[key] = original; }); };
  intercept(prisma.project, "findFirst", lookup);
  const delegate = {
    findUnique: async () => row,
    findFirst: async () => row,
    findUniqueOrThrow: async () => row,
    updateMany: async ({where,data}) => { if(row.revision!==where.revision || row.clientId!==where.clientId)return {count:0};row={...row,...data,revision:row.revision+data.revision.increment};return {count:1}; },
    create: async ({data}) => (row = { id: "draft", tenantId: null, revision: 0, updatedAt: new Date(), ...data }),
    update: async ({data}) => (row = { ...row, ...data, revision: row.revision + (data.revision?.increment || 0) }),
    findMany: async () => row ? [row] : [],
  };
  for(const method of ["findMany","findFirst","findUniqueOrThrow","updateMany"]) intercept(prisma.projectTenant, method, delegate[method]);
  const tx = { $queryRaw: async () => [], project: {findFirst: lookup, update: async () => assert.fail("Unexpected project network grant")}, projectTenant: delegate,
    productionRequest: {upsert: async ({create, update}) => (productionRequest = productionRequest ? {...productionRequest, ...update} : create)}, auditLog: {create: async () => ({})} };
  t.mock.method(prisma, "$transaction", async fn => fn(tx));
  t.mock.method(globalThis, "fetch", async () => assert.fail("Unexpected outbound request"));
  return { project, row: () => row, setRow: value => {row = value;}, request: () => productionRequest };
}
test("Mainnet drafts can be saved and updated without granting production access or registering a domain", async t => {
  const f = fixture(t);
  const created = await saveProductionDraft("owner", "project", {...policy, expectedRevision: 0});
  assert.equal(created.state.status, "draft"); assert.equal(created.revision, 0);
  assert.equal(f.row().tenantId, null); assert.deepEqual(f.project.tenantNetworks, ["TESTNET"]);
  await saveProductionDraft("owner", "project", {...policy, origins: ["https://next.example.test"], expectedRevision: 0});
  assert.equal(f.row().revision, 1);
  await assert.rejects(saveProductionDraft("owner", "project", {...policy, expectedRevision: 0}), {statusCode: 409});
});
test("drafts reject foreign projects, invalid policies, localhost and unsupported networks", async t => {
  fixture(t);
  for (const [account, project, input] of [
    ["foreign", "project", {...policy, expectedRevision: 0}], ["owner", "foreign", {...policy, expectedRevision: 0}],
    ["owner", "project", {...policy, expectedRevision: -1}], ["owner", "project", {...policy, expectedRevision: 0, network: "TESTNET"}],
    ["owner", "project", {...policy, expectedRevision: 0, origins: ["http://example.test"]}],
    ["owner", "project", {...policy, expectedRevision: 0, rpId: "localhost", origins: ["http://localhost:5173"], localDevelopment: true}],
  ]) await assert.rejects(saveProductionDraft(account, project, input));
});
test("a draft cannot overwrite started, unknown, active or differently bound registrations", async t => {
  const f = fixture(t);
  await saveProductionDraft("owner", "project", {...policy, expectedRevision: 0});
  const saved = {...f.row()};
  for (const patch of [{state: null}, {state:{status:"active"}}, {tenantId:"ab".repeat(32)}, {clientId:"rotated-client"}]) {
    f.setRow({...saved, ...patch});
    await assert.rejects(saveProductionDraft("owner", "project", {...policy, expectedRevision:0}), {statusCode:409});
  }
});
test("requesting review leaves networks unchanged and cannot submit an unapproved Mainnet draft", async t => {
  const f = fixture(t);
  await saveProductionDraft("owner", "project", {...policy, expectedRevision:0});
  const data = await requestProduction("owner", "project");
  assert.equal(data.productionRequest.status, "pending");
  assert.deepEqual(f.project.tenantNetworks, ["TESTNET"]);
  await assert.rejects(requestTenant("owner", "project", policy), {statusCode:403});
  assert.equal(f.row().state.status, "draft");
  assert.equal(f.row().revision, 0);
});
test("production simulation is unavailable outside the local sandbox", async t => {
  fixture(t); assert.equal(env.LOCAL_SANDBOX, false);
  await assert.rejects(requestProduction("owner", "project", true));
});

test("DNS results are revision-bound; editing invalidates prior verification",async t=>{
 const f=fixture(t);await saveProductionDraft("owner","project",{...policy,expectedRevision:0});
 const token=f.row().state.domainVerification.dns.value;
 await verifyProductionDomain("owner","project",async()=>[[token]]);
 assert.equal(f.row().state.domainVerification.status,"verified");assert.deepEqual(f.project.tenantNetworks,["TESTNET"]);
 await saveProductionDraft("owner","project",{...policy,origins:["https://next.example.test"],expectedRevision:1});
 assert.equal(f.row().state.domainVerification.status,"pending");assert.notEqual(f.row().state.domainVerification.dns.value,token);
 const nextToken=f.row().state.domainVerification.dns.value;
 await assert.rejects(verifyProductionDomain("owner","project",async()=>{f.setRow({...f.row(),revision:f.row().revision+1});return [[nextToken]];}),{statusCode:409});
 assert.equal(f.row().state.domainVerification.status,"pending");
 await assert.rejects(verifyProductionDomain("foreign","project",async()=>assert.fail()),{statusCode:404});
});
