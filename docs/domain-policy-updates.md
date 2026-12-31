# Updating a registered passkey domain

Open a project’s **Domains & origins**, select the network, then **Update domain**.
Enter the replacement RP ID and exact origins. Testnet also supports explicit
localhost development. The deployment authority and tenant ID remain unchanged.

1. Save the update. The current domain stays active.
2. Add the new DNS TXT record and select **Verify new domain**. A localhost
   Testnet policy does not need public DNS. Changing to HTTPS requires fresh proof.
3. Select **Request reactivation**. The request is saved for SocketFi authorization.
4. Refresh to check progress. A submitted transaction is polled while the page is
   open. The new configuration replaces the displayed active policy only after
   the core API confirms the factory’s new version and revision.

The deployed factory allows self-service *initial* Testnet registration through
its registrar. Revisions of an existing tenant require factory governance on both
networks. Requesting reactivation does not sign or submit a governance transaction.
Mainnet project access must already be provisioned. This release does not change
contract permissions or deploy a new factory.

## Existing wallets and passkeys

An update appends a policy version for future wallet creation; it does not rewrite
existing wallet snapshots. A localhost passkey cannot authenticate on a hosted RP
ID. Keep the original sign-in origin available for older wallets, or arrange an
explicit supported account/credential migration. Never delete accounts or recreate
wallets merely to make the domain configuration match.

## Requests, retries and expiry

- The console checks project ownership, network and both console/core revisions.
  An action from a stale tab cannot approve a different proposal.
- Editing an unsubmitted update creates a fresh challenge and invalidates its
  previous DNS verification. **Edit update** is available until reactivation is
  requested. It is also available after a confirmed failure or cancellation.
- A timeout is an unknown outcome. Refresh before retrying. The browser never
  automatically repeats a mutation.
- Pending requests are locked against edits while authorization is underway.
  If DNS proof expires during operator review, the operator must safely cancel
  the unsubmitted review before the developer renews it. A recorded transaction
  must be reconciled; cancellation cannot invalidate an externally signed copy.
- Existing configurations, credentials and accounts are not reset by this flow.

## Operator completion and rollout

Use the core API’s existing tenant governance workflow:
`POST /api/tenants/admin/:id/governance/prepare` with `action: policy`, distinct
configured governance approval addresses and a review reference. It rechecks
DNS and pins the current factory revision. Simulate and sign through the factory’s
actual governance authorities, then submit and call `governance/confirm` with the
transaction hash. The API verifies the exact operation and canonical state.
Never put administrator keys, signed payloads or project secrets in browser code.

Deploy the matching core API, console API and frontend together. No Prisma
migration, contract upgrade, signing-key rotation or npm SDK release is required
for this console flow. Local source and fixture tests do not update hosted services.

## Validation

`apps/api/test/domain-policy-update.test.mjs` covers ownership, stale revisions,
network/authority isolation, timeout recovery and confirmed policy adoption.
The core API tenant tests cover fresh DNS, governed requests, reconciliation and
snapshot preservation. `apps/web/scripts/test-console-domain-update.mjs` exercises
both networks and desktop/mobile layouts with intercepted synthetic responses.
It does not perform real DNS verification or submit transactions.
