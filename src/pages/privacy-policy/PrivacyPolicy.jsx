import { useNavigate } from "react-router-dom";

function PrivacyPolicy() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#f6f8fc] text-slate-900">
      <section className="py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          {/* Back */}
          <button
            onClick={() => navigate(-1)}
            className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"
          >
            ← Back
          </button>

          {/* Header */}
          <div className="mb-10">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Privacy Policy
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Last updated September 12, 2025
            </p>
          </div>

          {/* Intro */}
          <div className="mb-10 rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm leading-7 text-slate-600">
              SocketFi (“we,” “our,” or “us”) is committed to protecting your
              privacy. This Privacy Policy explains how we collect, use, and
              safeguard your information when you use our smart wallet and
              decentralized access platform (“SocketFi App”).
            </p>
          </div>

          {/* Sections */}
          <div className="space-y-10">
            {/* 1 */}
            <div className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-950">
                1. Information We Collect
              </h2>

              <p className="mt-4 text-sm text-slate-600">
                We may collect the following information when you use SocketFi:
              </p>

              <ul className="mt-5 space-y-3 text-sm text-slate-600">
                <li>
                  <strong>Account Data:</strong> Public wallet addresses,
                  Soroban smart wallet identifiers.
                </li>
                <li>
                  <strong>Authentication Data:</strong> Passkey credentials
                  stored locally on your device.
                </li>
                <li>
                  <strong>Transaction Data:</strong> Transaction hashes,
                  contract IDs, and signatures for approved actions.
                </li>
                <li>
                  <strong>Optional Data:</strong> Linked social accounts (email,
                  Twitter, Telegram, Discord), used only if enabled.
                </li>
                <li>
                  <strong>KYC Data:</strong> Required only for recovery or
                  regulatory compliance.
                </li>
              </ul>

              <p className="mt-5 text-sm text-slate-500">
                We do not collect or store your private keys. Private keys
                remain encrypted within independent signer nodes or securely
                stored on your device.
              </p>
            </div>

            {/* 2 */}
            <div className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-950">
                2. How We Use Your Information
              </h2>

              <ul className="mt-5 space-y-3 text-sm text-slate-600">
                <li>
                  Provide access to dApps within the Soroban and Stellar
                  ecosystem
                </li>
                <li>
                  Authenticate and authorize transactions using BLS-based
                  verification
                </li>
                <li>Enable optional social identity and sharing features</li>
                <li>Support account recovery processes when required</li>
                <li>Maintain platform security and prevent fraud</li>
              </ul>
            </div>

            {/* 3 */}
            <div className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-950">
                3. Data Sharing
              </h2>

              <ul className="mt-5 space-y-3 text-sm text-slate-600">
                <li>
                  We do not sell or share personal data with third parties
                </li>
                <li>
                  Social accounts are used only for optional linking and
                  recovery
                </li>
                <li>
                  Data may be disclosed only if required by law or regulation
                </li>
              </ul>
            </div>

            {/* 4 */}
            <div className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-950">
                4. Security
              </h2>

              <ul className="mt-5 space-y-3 text-sm text-slate-600">
                <li>All transactions require passkey-based approval</li>
                <li>
                  Private keys are encrypted and isolated across signer nodes
                </li>
                <li>
                  Aggregated BLS signatures require multi-node authentication
                </li>
                <li>
                  Strict verification is enforced for recovery or binding
                  requests
                </li>
              </ul>
            </div>

            {/* 5 */}
            <div className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-950">
                5. Your Rights
              </h2>

              <ul className="mt-5 space-y-3 text-sm text-slate-600">
                <li>
                  <strong>Access & Update:</strong> Manage your account and
                  social bindings at any time
                </li>
                <li>
                  <strong>Unlinking:</strong> Disconnect social accounts without
                  affecting wallet functionality
                </li>
                <li>
                  <strong>Data Deletion:</strong> Request deletion of
                  account-binding data via support
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default PrivacyPolicy;
