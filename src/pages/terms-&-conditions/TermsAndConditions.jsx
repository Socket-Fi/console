import { useNavigate } from "react-router-dom";

const TERMS_AND_CONDITIONS = [
  {
    title: "Acceptance of Terms",
    description:
      "By creating an account or using SocketFi, you agree to these Terms, our Privacy Policy, and all applicable laws.",
    list: [],
    footer: null,
  },
  {
    title: "Services Provided",
    description: null,
    list: [
      {
        text: "SocketFi provides Soroban-based smart wallets with on-chain authentication using BLS-12 signatures.",
      },
      {
        text: "Users may access decentralized applications (dApps) within the Soroban and Stellar ecosystem.",
      },
      {
        text: "Social profile binding (email, Twitter, Telegram, Discord) is optional and not required for wallet functionality.",
      },
    ],
    footer: null,
  },
  {
    title: "Wallet Security",
    description: null,
    list: [
      {
        text: "Private keys are encrypted and stored only in independent signer nodes or on your local device.",
      },
      { text: "SocketFi does not have direct access to user private keys." },
      {
        text: "You are responsible for securing your device and passkey credentials.",
      },
    ],
    footer: null,
  },
  {
    title: "Transaction Authorization",
    description: null,
    list: [
      { text: "All transactions require explicit user approval via passkey." },
      {
        text: "SocketFi coordinates with signer nodes to aggregate BLS signatures for on-chain verification.",
      },
      { text: "Once submitted, transactions are irreversible and final." },
    ],
    footer: null,
  },
  {
    title: "Social Account Binding & Recovery",
    description: null,
    list: [
      {
        text: "Binding social accounts is optional and is provided only for added convenience, such as humanized links and recovery options.",
      },
      {
        text: "Recovery requests may require additional verification, including KYC checks where applicable.",
      },
      {
        text: "SocketFi reserves the right to reject recovery requests that do not satisfy verification requirements.",
      },
    ],
    footer: null,
  },
  {
    title: "User Responsibilities",
    description: null,
    list: [
      {
        text: "You agree not to use SocketFi for illegal, fraudulent, or abusive purposes.",
      },
      {
        text: "You are responsible for all activity carried out through your account and wallet.",
      },
      {
        text: "You must comply with applicable laws and regulations in your jurisdiction relating to digital assets and decentralized applications.",
      },
    ],
    footer: null,
  },
];

function TermsCard({ index, title, description, list, footer }) {
  return (
    <div className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
      <div className="flex items-start gap-4">
        <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-950 text-sm font-semibold text-white">
          {index}
        </div>

        <div className="min-w-0">
          <h2 className="text-lg font-semibold tracking-tight text-slate-950 sm:text-xl">
            {title}
          </h2>

          {description && (
            <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
              {description}
            </p>
          )}

          {list && list.length > 0 && (
            <ul className="mt-4 space-y-3">
              {list.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                  <div className="text-sm leading-7 text-slate-600 sm:text-base">
                    {item.term && item.description ? (
                      <>
                        <span className="font-semibold text-slate-900">
                          {item.term}:
                        </span>{" "}
                        <span>{item.description}</span>
                      </>
                    ) : (
                      <span>{item.text}</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {footer && (
            <p className="mt-4 text-sm leading-7 text-slate-500 sm:text-base">
              {footer}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function TermsAndConditions() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#f6f8fc] text-slate-900">
      <section className="py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => navigate(-1)}
            className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"
          >
            ← Back
          </button>

          <div className="mb-10">
            <div className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500 shadow-sm">
              Legal
            </div>

            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Terms &amp; Conditions
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Last updated September 12, 2025
            </p>
          </div>

          <div className="mb-10 rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
            <p className="text-sm leading-7 text-slate-600 sm:text-base">
              Welcome to SocketFi. By accessing or using our smart wallet and
              platform, you agree to these Terms &amp; Conditions. Please read
              them carefully before using the service.
            </p>
          </div>

          <div className="space-y-6">
            {TERMS_AND_CONDITIONS.map((section, index) => (
              <TermsCard
                key={section.title}
                index={index + 1}
                title={section.title}
                description={section.description}
                list={section.list}
                footer={section.footer}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default TermsAndConditions;
