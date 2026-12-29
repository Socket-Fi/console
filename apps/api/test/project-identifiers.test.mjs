import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { prisma } from "../dist/src/config/prisma.js";
import { createProject, updateProject } from "../dist/src/services/project.service.js";
import { normalizeIdentifier } from "../dist/src/utils/normalize.js";

test("automatic identifiers remain unique under concurrent creation and stable on rename", async t => {
  assert.equal(process.env.LOCAL_SANDBOX, "true");
  assert.ok(new URL(process.env.DATABASE_URL).pathname.startsWith("/socketfi_console_local"));
  t.after(() => prisma.$disconnect());
  const account = await prisma.account.create({ data: { email: `identifiers-${randomUUID()}@example.test` } });
  const results = await Promise.all(Array.from({ length: 5 }, () => createProject(account.id, { name: "Café Pay & Co.", appType: "react" })));
  assert.deepEqual(results.map(r => r.project.identifier).sort(), ["cafe-pay-co", "cafe-pay-co-2", "cafe-pay-co-3", "cafe-pay-co-4", "cafe-pay-co-5"]);
  const first = results.find(r => r.project.identifier === "cafe-pay-co").project;
  const renamed = await updateProject(account.id, first.id, { name: "New display name" });
  assert.equal(renamed.identifier, first.identifier);
  await assert.rejects(updateProject(account.id, first.id, { identifier: "changed" }), error => error.statusCode === 409);
  await prisma.project.update({ where: { id: first.id }, data: { status: "ARCHIVED" } });
  const sixth = await createProject(account.id, { name: "Café Pay & Co.", identifier: "caller-supplied", appType: "react" });
  assert.equal(sixth.project.identifier, "cafe-pay-co-6", "Archived identifiers remain reserved and caller cannot override allocation");
  const fallback = await createProject(account.id, { name: "🚀", appType: "react" });
  assert.equal(fallback.project.identifier, "project");
  assert.ok(normalizeIdentifier("a".repeat(120)).length <= 64);
  assert.equal(normalizeIdentifier("  My   New APP!  "), "my-new-app");
});
