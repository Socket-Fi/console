# Self-service Testnet domain updates

Developers can edit localhost ports or replace a registered business domain on
Testnet. A business-domain change requires a fresh DNS ownership proof. After
verification, **Activate update** submits the new policy without a manual approval
request. Mainnet keeps the existing SocketFi review flow.

The console displays **Preparing domain update**, **Confirming domain update**, and
**Domain update confirmed** separately. Reloading a submitted request resumes status
checks. Existing pending Testnet requests can also be activated; an expired proof
can be renewed with **Edit update**. Existing wallets retain their original policy.

Deploy this UI with the core API's policy-signer implementation and an upgraded
factory with an active policy signer. The console never receives a signing secret.
No database migration is needed for the optional `change.selfService` state field
or `preparing` status. Missing core signing configuration must be resolved by the
operator; it is not a developer approval requirement.

Validation uses synthetic API responses for localhost and verified business-domain
updates, Mainnet review, interrupted requests and 1440/390/320px layouts. This does
not replace a real TESTNET acceptance transaction after the governed rollout.
