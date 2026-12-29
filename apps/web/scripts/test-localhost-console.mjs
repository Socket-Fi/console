// Loopback TESTNET acceptance. Never prints codes, credentials, assertions or signed payloads.
// Setting SOCKETFI_LIVE_LOCALHOST_ACCEPTANCE=1 explicitly enables one Testnet policy registration.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
const web = "http://127.0.0.1:5177", api = "http://127.0.0.1:6061/api/v1";
const environment = await (await fetch(api + "/environment")).json();
assert.equal(environment.data.sandbox, false);
assert.deepEqual(environment.data.networks, ["TESTNET"]);
assert.equal(environment.data.emailCapture, true);
assert.equal(environment.data.paymasterProvisioning, false);
const live = process.env.SOCKETFI_LIVE_LOCALHOST_ACCEPTANCE === "1";
const resume = process.env.SOCKETFI_RESUME_LOCALHOST_ACCEPTANCE === "1";
assert.ok(!(live && resume), "Choose a new registration or existing-registration reconciliation.");
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
page.setDefaultTimeout(20000);
const artifacts = process.env.CONSOLE_SCREENSHOTS || "/tmp/socketfi-localhost-console";
await mkdir(artifacts, { recursive: true });
let stage = "sign-in";
const errors = [];
page.on("pageerror", error => errors.push(error.name));
await context.route("**/*", route => {
  const url = new URL(route.request().url());
  if (["127.0.0.1", "localhost"].includes(url.hostname)) return route.continue();
  return route.abort();
});
async function capture(name) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "No horizontal overflow");
  await page.screenshot({ path: `${artifacts}/${name}.png`, fullPage: true, animations: "disabled" });
}
async function ownDeployment() {
  if (await page.getByLabel("Deployment authority").count()) return;
  await page.getByRole("combobox", { name: "Account deployment", exact: true }).click();
  await page.getByRole("option", { name: "My own authority", exact: true }).click();
}
try {
  const existingMessages = resume ? await (await fetch("http://127.0.0.1:8027/api/v1/messages")).json() : null;
  const email = resume ? existingMessages.messages.flatMap(m => m.To).find(to => /^localhost-[a-f0-9-]+@example\.test$/.test(to.Address)).Address : `localhost-${randomUUID()}@example.test`;
  await page.goto(web);
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Send code", exact: true }).click();
  await page.getByLabel("Verification code").waitFor();
  const messages = await (await fetch("http://127.0.0.1:8027/api/v1/messages")).json();
  const message = messages.messages.find(item => item.To.some(to => to.Address === email));
  assert.ok(message);
  const content = await (await fetch(`http://127.0.0.1:8027/api/v1/message/${message.ID}`)).json();
  await page.getByLabel("Verification code").fill(content.Text.match(/verification code is: (\d{6})/)[1]);
  await page.getByRole("button", { name: "Verify code", exact: true }).click();
  if (resume) {
    stage = "reconcile-existing-registration";
    await page.getByRole("button", { name: "Create project", exact: true }).waitFor();
    let activationCalls = 0, refreshCalls = 0, listCalls = 0;
    // Reproduce a lost activation response without sending another transaction.
    // Only the first displayed status is simulated; refresh reads the real API.
    await page.route("**/api/v1/projects/*/tenants", async route => {
      const response = await route.fetch();
      const body = await response.json();
      if (listCalls++ === 0) body.data.tenants[0].state.status = "verified";
      await route.fulfill({ response, json: body });
    });
    await page.route("**/api/v1/projects/*/tenants/*/activate", async route => {
      activationCalls++;
      await route.fulfill({ status: 503, json: { error: { message: "The result could not be confirmed. Refresh the status before trying again." } } });
    });
    await page.route("**/api/v1/projects/*/tenants/*/refresh", async route => { refreshCalls++; await route.continue(); });
    await page.goto(web + "/domains");
    await page.getByText("Ready for local development", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Activate on Testnet", exact: true }).click();
    await page.getByText("Waiting for network confirmation.", { exact: false }).waitFor();
    assert.equal(await page.getByRole("button", { name: "Activate on Testnet", exact: true }).isDisabled(), true);
    await page.getByRole("heading", { name: "Integration details", exact: true }).waitFor({ timeout: 60000 });
    assert.equal(activationCalls, 1);
    assert.ok(refreshCalls >= 1);
    assert.equal(await page.getByText("The result could not be confirmed.", { exact: false }).count(), 0);
    const explorer = await page.getByRole("link", { name: "View transaction" }).getAttribute("href");
    assert.match(explorer, /^https:\/\/stellar\.expert\/explorer\/testnet\/tx\/[a-f0-9]{64}$/);
    await capture("localhost-confirmed");
    await page.setViewportSize({ width: 390, height: 844 });
    await capture("localhost-confirmed-mobile");
    await writeFile(`${artifacts}/registration.json`, JSON.stringify({ network: "TESTNET", origin: "http://localhost:3000", explorer, confirmed: true }, null, 2));
    console.log("Confirmed existing TESTNET localhost policy:", explorer);
    console.log("PASS: uncertain activation automatically reconciled; no registration transaction resubmitted.");
  } else {
  await page.getByLabel("Full name").fill("Local Developer");
  await page.getByLabel("Company or team name").fill("Localhost acceptance");
  await page.getByRole("button", { name: "Complete setup" }).click();
  stage = "create-project";
  await page.getByRole("button", { name: "Create project", exact: true }).click();
  await page.getByLabel("Project name", { exact: true }).fill("Localhost acceptance");
  await page.getByRole("dialog").getByRole("button", { name: "Create project", exact: true }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Open project", exact: true }).click();
  await page.getByRole("button", { name: "Configure passkey domain", exact: true }).click();
  stage = "localhost-toggle";
  await page.getByText("Use localhost", { exact: true }).click();
  assert.equal(await page.getByRole("switch", { name: "Use localhost" }).isChecked(), true);
  assert.equal(await page.getByLabel("Passkey domain (RP ID)").inputValue(), "localhost");
  assert.equal(await page.getByLabel("Passkey domain (RP ID)").getAttribute("readonly"), "");
  assert.equal(await page.getByLabel("Local port").inputValue(), "5173");
  await page.getByLabel("Local port").fill("3000");
  assert.equal(await page.getByLabel("Local website origin").textContent(), "http://localhost:3000");
  await ownDeployment();
  await page.getByLabel("Deployment authority").fill("GA2GUXDROYLCJSJXL5B5CN3Q4YPYFROPVG57WEERKL5CVRYOCNU74QV6");
  await capture("localhost-desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  await capture("localhost-mobile");
  await page.getByLabel("Local port").fill("65536");
  await page.getByRole("button", { name: "Review local setup" }).click();
  await page.getByText("Enter a port between 1 and 65535.", { exact: true }).waitFor();
  await page.getByLabel("Local port").fill("80");
  assert.equal(await page.getByText("Enter a port between 1 and 65535.", { exact: true }).count(), 0);
  assert.equal(await page.getByLabel("Local website origin").textContent(), "http://localhost");
  await page.getByText("Use localhost", { exact: true }).click();
  assert.equal(await page.getByRole("switch", { name: "Use localhost" }).isChecked(), false);
  await page.getByLabel("Allowed website origins").waitFor();
  await page.getByText("Use localhost", { exact: true }).click();
  assert.equal(await page.getByRole("switch", { name: "Use localhost" }).isChecked(), true);
  await page.getByLabel("Local port").fill("3000");
  await page.setViewportSize({ width: 320, height: 740 });
  await capture("localhost-compact");
  stage = "review-local-policy";
  await page.getByRole("button", { name: "Review local setup" }).click();
  await page.getByText("Ready for local development", { exact: true }).waitFor();
  assert.equal(await page.getByText("Add this DNS TXT record", { exact: true }).count(), 0);
  await capture("localhost-review");
  await page.reload();
  await page.getByText("Ready for local development", { exact: true }).waitFor();
  assert.equal(await page.getByText("Add this DNS TXT record", { exact: true }).count(), 0);
  if (live) {
    stage = "live-testnet-registration";
    await page.getByRole("button", { name: "Activate on Testnet", exact: true }).click();
    await page.getByRole("heading", { name: "Integration details", exact: true }).waitFor({ timeout: 150000 });
    const explorer = await page.getByRole("link", { name: "View transaction" }).getAttribute("href");
    assert.match(explorer, /^https:\/\/stellar\.expert\/explorer\/testnet\/tx\/[a-f0-9]{64}$/);
    await capture("localhost-confirmed");
    await writeFile(`${artifacts}/registration.json`, JSON.stringify({ network: "TESTNET", origin: "http://localhost:3000", explorer, confirmed: true }, null, 2));
    console.log("Confirmed TESTNET localhost policy:", explorer);
  }
  }
  stage = "browser-webauthn";
  const credentialPage = await context.newPage();
  await credentialPage.route("http://localhost:3000/", route => route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Localhost passkey acceptance</title>" }));
  const cdp = await context.newCDPSession(credentialPage);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", { options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  await credentialPage.goto("http://localhost:3000/");
  const verified = await credentialPage.evaluate(async () => {
    const created = await navigator.credentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { id: "localhost", name: "Local development" }, user: { id: crypto.getRandomValues(new Uint8Array(32)), name: "fixture", displayName: "Fixture" }, pubKeyCredParams: [{ type: "public-key", alg: -7 }], authenticatorSelection: { userVerification: "required", residentKey: "required" }, attestation: "none" } });
    const assertion = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: "localhost", allowCredentials: [{ type: "public-key", id: created.rawId }], userVerification: "required" } });
    const client = JSON.parse(new TextDecoder().decode(assertion.response.clientDataJSON));
    const auth = new Uint8Array(assertion.response.authenticatorData);
    const rpHash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("localhost")));
    return client.origin === location.origin && rpHash.every((byte, i) => byte === auth[i]) && (auth[32] & 5) === 5;
  });
  assert.equal(verified, true, "Browser assertion binds localhost RP, exact origin and required user verification");
  assert.deepEqual(errors, []);
  console.log(resume ? "PASS: existing registration, compact layouts and virtual-authenticator localhost ceremony." : "PASS: localhost toggle, port validation, review persistence, no DNS, compact layouts and virtual-authenticator localhost ceremony.");
} catch (error) {
  if (stage !== "sign-in" && stage !== "create-project") {
    await page.screenshot({ path: `${artifacts}/failed.png`, fullPage: true });
    console.error(error.name, String(error.message).split("\n")[0]);
  }
  console.error("Localhost acceptance failed at:", stage, "No private response or credential details emitted.");
  process.exitCode = 1;
} finally { await browser.close(); }
