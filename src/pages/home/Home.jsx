import { useEffect, useMemo, useState } from "react";
import dashboard from "../../assets/dashboard.png";
import {
  ArrowRight,
  BadgeCheck,
  Blocks,
  Bot,
  ChevronRight,
  Coins,
  Globe,
  Link2,
  LockKeyhole,
  MessageCircleCode,
  ShieldCheck,
  Wallet,
  Zap,
} from "lucide-react";

export const BASE_URL =
  import.meta.env.VITE_ENV === "PRODUCTION"
    ? "https://server.socket.fi"
    : "http://localhost:3020";

const DEFAULT_STATS = {
  visits: 0,
  users: 0,
  transactions: 0,
  transactionVolume: 0,
};

function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

function SectionEyebrow({ children }) {
  return (
    <div className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-300 backdrop-blur-sm">
      {children}
    </div>
  );
}

function LightEyebrow({ children }) {
  return (
    <div className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500 shadow-sm">
      {children}
    </div>
  );
}

function CapabilityPill({ icon: Icon, children }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/90 px-4 py-2 text-sm font-medium text-slate-700 shadow-[0_6px_20px_rgba(15,23,42,0.05)] backdrop-blur">
      <Icon className="h-4 w-4 text-slate-500" />
      <span>{children}</span>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, description, accent = "indigo" }) {
  const accentMap = {
    indigo: "bg-indigo-50 text-indigo-600 ring-indigo-100",
    emerald: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    sky: "bg-sky-50 text-sky-600 ring-sky-100",
    violet: "bg-violet-50 text-violet-600 ring-violet-100",
    amber: "bg-amber-50 text-amber-600 ring-amber-100",
    slate: "bg-slate-100 text-slate-700 ring-slate-200",
  };

  return (
    <div className="group rounded-[28px] border border-slate-200/80 bg-white/95 p-6 shadow-[0_12px_40px_rgba(15,23,42,0.05)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
      <div
        className={cn(
          "inline-flex rounded-2xl p-3 ring-1",
          accentMap[accent] || accentMap.indigo
        )}
      >
        <Icon className="h-5 w-5" />
      </div>

      <h3 className="mt-5 text-lg font-semibold tracking-tight text-slate-950">
        {title}
      </h3>
      <p className="mt-2 text-sm leading-7 text-slate-600">{description}</p>
    </div>
  );
}

function ProofCard({ label, value }) {
  return (
    <div className="rounded-[24px] border border-white/10 bg-white/[0.04] px-5 py-5 backdrop-blur-sm">
      <div className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
        {value}
      </div>
      <div className="mt-2 text-sm text-slate-300">{label}</div>
    </div>
  );
}

function MiniOverlay({
  title,
  description,
  icon: Icon,
  className = "",
  iconClass = "",
}) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute hidden rounded-2xl border border-slate-200/70 bg-white/95 px-4 py-3 shadow-[0_20px_50px_rgba(15,23,42,0.14)] backdrop-blur-xl md:block",
        className
      )}
    >
      <div className="flex items-center gap-3">
        <div
          className={`rounded-xl bg-emerald-50 p-2 text-emerald-600 ${iconClass}`}
        >
          <Icon className="h-4 w-4" />
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
            {title}
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}

function StatInline({ label, value }) {
  return (
    <div className="rounded-[22px] border border-slate-200/80 bg-white px-5 py-4 shadow-[0_10px_30px_rgba(15,23,42,0.05)]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-xl font-semibold tracking-tight text-slate-950 sm:text-2xl">
        {value}
      </p>
    </div>
  );
}

function Bullet({ children }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-slate-50 px-4 py-3">
      <BadgeCheck className="mt-0.5 h-4 w-4 text-emerald-600" />
      <p className="text-sm leading-6 text-slate-700">{children}</p>
    </div>
  );
}

export default function Home() {
  const [stats, setStats] = useState(DEFAULT_STATS);
  const [loading, setLoading] = useState(true);

  const formattedStats = useMemo(() => {
    const formatNumber = (value) =>
      new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 2,
      }).format(Number(value || 0));

    return {
      visits: formatNumber(stats.visits),
      users: formatNumber(stats.users),
      transactions: formatNumber(stats.transactions),
      assetValue: `$${formatNumber(stats.transactionVolume)}`,
    };
  }, [stats]);

  const visits = loading ? "—" : formattedStats.visits;
  const users = loading ? "—" : formattedStats.users;
  const transactions = loading ? "—" : formattedStats.transactions;
  const assetValue = loading ? "—" : formattedStats.assetValue;

  useEffect(() => {
    let isMounted = true;

    async function trackVisitIfNeeded() {
      const VISIT_WINDOW = 10 * 60 * 1000;
      const now = Date.now();

      const lastVisit = Number(
        localStorage.getItem("socketfi_last_visit") || 0
      );

      const shouldTrackVisit = now - lastVisit >= VISIT_WINDOW;

      if (!shouldTrackVisit) return;

      localStorage.setItem("socketfi_last_visit", String(now));

      await fetch(`${BASE_URL}/analytics/visit`, {
        method: "POST",
      });
    }

    async function fetchStats() {
      try {
        await trackVisitIfNeeded();

        const res = await fetch(`${BASE_URL}/analytics/stats`);
        const data = await res.json();

        if (!res.ok || !data.success) {
          throw new Error(data.message || "Failed to load stats");
        }

        if (!isMounted) return;

        setStats({
          visits: Number(data.data?.visits || 0),
          users: Number(data.data?.users || 0),
          transactions: Number(data.data?.transactions || 0),
          transactionVolume: Number(data.data?.transactionVolume || 0),
        });
      } catch (err) {
        console.error("ANALYTICS ERROR:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchStats();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const VISIT_WINDOW = 10 * 60 * 1000;

    const lastVisit = Number(localStorage.getItem("socketfi_last_visit") || 0);
    const now = Date.now();

    const shouldTrackVisit = now - lastVisit >= VISIT_WINDOW;

    if (shouldTrackVisit) {
      localStorage.setItem("socketfi_last_visit", String(now));
    }

    fetch(`${BASE_URL}/analytics/visit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ trackVisit: shouldTrackVisit }),
    }).catch(console.error);
  }, []);

  return (
    <div className="min-h-screen bg-[#f6f8fc] text-slate-900">
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-[#f7f9fc]">
        <div className="absolute inset-0">
          <div className="absolute left-[-8%] top-[-8%] h-[420px] w-[420px] rounded-full bg-indigo-300/12 blur-3xl" />
          <div className="absolute right-[-10%] top-[8%] h-[420px] w-[420px] rounded-full bg-sky-300/10 blur-3xl" />
          <div className="absolute bottom-[-12%] left-[35%] h-[360px] w-[360px] rounded-full bg-violet-300/10 blur-3xl" />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.7),rgba(246,248,252,0.95))]" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-12 sm:px-6 lg:px-8 lg:pb-20 lg:pt-16">
          <div className="grid items-center gap-14 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/90 px-4 py-2 text-sm font-medium text-indigo-700 shadow-sm backdrop-blur">
                <Wallet className="h-4 w-4" />
                Soroban smart wallet infrastructure for seamless interactions
              </div>

              <h1 className="mt-6 text-4xl font-semibold leading-[1.02] tracking-tight text-slate-950 sm:text-5xl lg:text-[4.2rem]">
                Smart wallets
                <br />
                with social intent
                <br />
                built in.
              </h1>

              <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 sm:text-[17px]">
                SocketFi brings smart contract wallets, flexible gas handling,
                social-triggered transaction flows, and unified dApp access into
                one refined product experience designed for real users.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a
                  href="https://app.socket.fi/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-950 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Launch App
                  <ArrowRight className="h-4 w-4" />
                </a>

                <a
                  href="https://docs.socket.fi/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Read Documentation
                  <ChevronRight className="h-4 w-4" />
                </a>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <CapabilityPill icon={LockKeyhole}>
                  Smart contract wallets
                </CapabilityPill>
                <CapabilityPill icon={Coins}>
                  Flexible gas payments
                </CapabilityPill>
                <CapabilityPill icon={Bot}>
                  Social intent execution
                </CapabilityPill>
                <CapabilityPill icon={Globe}>
                  Unified dApp access
                </CapabilityPill>
              </div>
            </div>

            <div className="relative">
              <div className="absolute -left-10 top-16 hidden h-40 w-40 rounded-full bg-indigo-200/30 blur-3xl lg:block" />
              <div className="absolute -right-8 bottom-10 hidden h-44 w-44 rounded-full bg-sky-200/30 blur-3xl lg:block" />

              <div className="relative rounded-[34px] border border-slate-200/80 bg-white/90 p-3 shadow-[0_30px_100px_rgba(15,23,42,0.14)] backdrop-blur">
                <div className="rounded-[28px] border border-slate-200 bg-[#eef3f9] p-2">
                  <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-inner">
                    <img
                      src={dashboard}
                      alt="SocketFi app dashboard"
                      className="h-auto w-full object-cover"
                    />
                  </div>
                </div>

                <MiniOverlay
                  title="Gas abstraction"
                  description="Flexible fee handling built in"
                  icon={Zap}
                  className="left-5 top-5"
                  iconClass="bg-indigo-50 text-indigo-600"
                />

                <MiniOverlay
                  title="Social intent"
                  description="Trigger, review, approve"
                  icon={MessageCircleCode}
                  className="bottom-6 right-5"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto -mt-2 max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatInline label="Site visits" value={visits} />
          <StatInline label="Users" value={users} />
          <StatInline label="Transactions" value={transactions} />
          <StatInline label="Transaction Volume" value={assetValue} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-end">
          <div className="max-w-2xl">
            <LightEyebrow>Core features</LightEyebrow>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Designed like a product, not a wallet extension page
            </h2>
            <p className="mt-4 text-base leading-8 text-slate-600">
              SocketFi is not just a wallet connection layer. It is a premium
              smart wallet surface for executing, approving, and managing
              onchain interactions securely and with control, and extensibility.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              "Social-triggered payment flows",
              "Wallet-native approval experience",
              "Smart account flexibility",
              "Clean app-to-landing continuity",
            ].map((item) => (
              <div
                key={item}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm font-medium text-slate-700 shadow-[0_8px_24px_rgba(15,23,42,0.04)]"
              >
                {item}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <FeatureCard
            icon={Wallet}
            accent="indigo"
            title="Smart wallet accounts"
            description="Create and use contract-based wallets with richer account behavior and a more capable execution model than conventional wallets."
          />
          <FeatureCard
            icon={Zap}
            accent="sky"
            title="Gas abstraction"
            description="Support more flexible fee experiences so transactions can feel smoother, more accessible, and better aligned with user intent."
          />
          <FeatureCard
            icon={Link2}
            accent="violet"
            title="Unified dApp access"
            description="Connect to decentralized applications from one premium wallet surface instead of fragmented app and wallet flows."
          />
          <FeatureCard
            icon={Bot}
            accent="emerald"
            title="Social intent transactions"
            description="Convert social actions into wallet-managed transaction flows that users can review, approve, and execute with context."
          />
          <FeatureCard
            icon={ShieldCheck}
            accent="amber"
            title="User-controlled security"
            description="Keep advanced wallet actions understandable with approvals, trusted-source handling, and clear transaction visibility."
          />
          <FeatureCard
            icon={Blocks}
            accent="slate"
            title="Extensible wallet rails"
            description="Built to support evolving product experiences, embedded flows, campaign interactions, and broader onchain execution patterns."
          />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-[30px] border border-slate-200/80 bg-white p-7 shadow-[0_14px_40px_rgba(15,23,42,0.05)] sm:p-8">
            <div className="inline-flex rounded-2xl bg-indigo-50 p-3 text-indigo-600 ring-1 ring-indigo-100">
              <Bot className="h-5 w-5" />
            </div>

            <h3 className="mt-5 text-2xl font-semibold tracking-tight text-slate-950">
              Social-first transaction flows
            </h3>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              SocketFi makes social-triggered transactions feel like part of the
              wallet itself, not an awkward external handoff. Users can review
              origin, inspect intent, and decide exactly when to proceed.
            </p>

            <div className="mt-6 space-y-3">
              <Bullet>Intent-based payment and request flows</Bullet>
              <Bullet>Approval before broadcast or execution</Bullet>
              <Bullet>Source-aware transaction visibility</Bullet>
              <Bullet>Clear queue for pending and completed actions</Bullet>
            </div>
          </div>

          <div className="rounded-[30px] border border-slate-200/80 bg-white p-7 shadow-[0_14px_40px_rgba(15,23,42,0.05)] sm:p-8">
            <div className="inline-flex rounded-2xl bg-slate-100 p-3 text-slate-700 ring-1 ring-slate-200">
              <Globe className="h-5 w-5" />
            </div>

            <h3 className="mt-5 text-2xl font-semibold tracking-tight text-slate-950">
              Built for real product usage
            </h3>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              Built around how users interact with applications, approve
              transactions, and manage assets—bringing everything into one
              seamless experience instead of fragmented wallet flows.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                "Refined visual hierarchy",
                "Premium wallet-style surfaces",
                "App-derived design language",
                "Production-ready presentation",
              ].map((item) => (
                <div
                  key={item}
                  className="rounded-2xl border border-slate-200 bg-[#f8fafc] px-4 py-4 text-sm font-medium text-slate-700"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="relative overflow-hidden rounded-[36px] border border-slate-800 bg-slate-950 p-8 text-white shadow-[0_24px_80px_rgba(15,23,42,0.18)] sm:p-10 lg:p-12">
          <div className="absolute inset-0">
            <div className="absolute left-[-8%] top-[-15%] h-[280px] w-[280px] rounded-full bg-indigo-500/20 blur-3xl" />
            <div className="absolute right-[-5%] bottom-[-18%] h-[280px] w-[280px] rounded-full bg-sky-400/15 blur-3xl" />
          </div>

          <div className="relative grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.55fr)] lg:items-end">
            <div className="max-w-2xl">
              <SectionEyebrow>SocketFi</SectionEyebrow>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl lg:text-[2.8rem]">
                A smarter wallet layer for modern onchain experiences
              </h2>
              <p className="mt-4 text-base leading-8 text-slate-300">
                Hold assets, connect to applications, manage social-triggered
                transactions, and unlock more flexible execution flows from one
                clean and cohesive wallet product.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a
                  href="https://app.socket.fi/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-semibold text-slate-950 transition hover:bg-slate-100"
                >
                  Open SocketFi
                  <ArrowRight className="h-4 w-4" />
                </a>

                <a
                  href="https://docs.socket.fi/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Read Docs
                </a>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <ProofCard label="Users" value={users} />
              <ProofCard label="Transactions" value={transactions} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
