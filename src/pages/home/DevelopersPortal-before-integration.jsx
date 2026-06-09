import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronRight,
  Clipboard,
  Code2,
  Copy,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Plus,
  RefreshCcw,
  Rocket,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
  Smartphone,
  X,
} from "lucide-react";

function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

function randomId(prefix) {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let value = "";
  for (let i = 0; i < 28; i++) {
    value += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}_${value}`;
}

function makeSecret() {
  return randomId("sf_secret_live");
}

function maskKey(key) {
  if (!key) return "••••••••";
  return `${key.slice(0, 14)}••••••••••••${key.slice(-6)}`;
}

function Button({ children, className, variant = "primary", ...props }) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" &&
          "bg-slate-950 text-white hover:bg-slate-800 shadow-[0_14px_30px_rgba(15,23,42,0.14)]",
        variant === "secondary" &&
          "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
        variant === "soft" &&
          "border border-indigo-100 bg-indigo-50 text-indigo-700 hover:bg-indigo-100",
        variant === "danger" &&
          "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
        variant === "ghost" && "text-slate-600 hover:bg-slate-100",
        className
      )}
    >
      {children}
    </button>
  );
}

function Field({ label, hint, ...props }) {
  return (
    <label className="block">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-slate-800">{label}</span>
        {hint ? <span className="text-xs text-slate-400">{hint}</span> : null}
      </div>
      <input
        {...props}
        className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
      />
    </label>
  );
}

function TextArea({ label, hint, ...props }) {
  return (
    <label className="block">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-slate-800">{label}</span>
        {hint ? <span className="text-xs text-slate-400">{hint}</span> : null}
      </div>
      <textarea
        {...props}
        className="min-h-[96px] w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
      />
    </label>
  );
}

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }

  return (
    <button
      onClick={copy}
      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function GoogleIcon() {
  return (
    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs font-bold text-slate-950">
      G
    </div>
  );
}

function GithubMark() {
  return (
    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-950 text-[10px] font-bold text-white">
      GH
    </div>
  );
}

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function continueWith(provider) {
    onAuth({
      provider,
      email:
        provider === "email"
          ? email
          : provider === "google"
          ? "founder@example.com"
          : "developer@github.example",
    });
  }

  return (
    <div className="min-h-screen bg-[#f6f8fc] text-slate-900">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute left-[-10%] top-[-10%] h-[440px] w-[440px] rounded-full bg-indigo-300/20 blur-3xl" />
        <div className="absolute right-[-10%] top-[15%] h-[420px] w-[420px] rounded-full bg-sky-300/20 blur-3xl" />
      </div>

      <div className="relative mx-auto grid min-h-screen max-w-7xl items-center gap-10 px-4 py-8 lg:grid-cols-[1fr_0.9fr] lg:px-8">
        <section className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/90 px-4 py-2 text-sm font-medium text-indigo-700 shadow-sm">
            <Wallet className="h-4 w-4" />
            SocketFi Developer Portal
          </div>

          <h1 className="mt-6 text-4xl font-semibold leading-[1.03] tracking-tight text-slate-950 sm:text-5xl lg:text-[4.4rem]">
            Build embedded smart wallets into your app.
          </h1>

          <p className="mt-6 max-w-xl text-base leading-8 text-slate-600">
            Create projects, generate client credentials, configure domains, and
            manage SocketFi integrations from one developer workspace.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              ["Passkey-ready", ShieldCheck],
              ["OAuth-style apps", KeyRound],
              ["Transaction flows", Rocket],
            ].map(([label, Icon]) => (
              <div
                key={label}
                className="rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm"
              >
                <Icon className="h-5 w-5 text-indigo-600" />
                <p className="mt-3 text-sm font-semibold text-slate-800">
                  {label}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-md">
          <div className="rounded-[32px] border border-slate-200 bg-white/90 p-3 shadow-[0_30px_90px_rgba(15,23,42,0.14)]">
            <div className="rounded-[26px] border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-indigo-700">
                    Welcome
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
                    {mode === "signup" ? "Create your account" : "Sign in"}
                  </h2>
                </div>
                <div className="rounded-2xl bg-slate-950 p-3 text-white">
                  <LockKeyhole className="h-5 w-5" />
                </div>
              </div>

              <div className="mt-6 grid gap-3">
                <Button
                  variant="secondary"
                  onClick={() => continueWith("google")}
                >
                  <GoogleIcon />
                  Continue with Google
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => continueWith("github")}
                >
                  <GithubMark />
                  Continue with GitHub
                </Button>
              </div>

              <div className="my-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-xs font-medium text-slate-400">or</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <div className="space-y-4">
                <Field
                  label="Email address"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <Field
                  label="Password"
                  type="password"
                  placeholder="Create a secure password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />

                <Button
                  className="w-full"
                  disabled={!email || !password}
                  onClick={() => continueWith("email")}
                >
                  {mode === "signup" ? "Create account" : "Sign in"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>

              <p className="mt-6 text-center text-sm text-slate-500">
                {mode === "signup"
                  ? "Already have an account?"
                  : "New to SocketFi?"}{" "}
                <button
                  onClick={() =>
                    setMode(mode === "signup" ? "login" : "signup")
                  }
                  className="font-semibold text-indigo-700"
                >
                  {mode === "signup" ? "Sign in" : "Create account"}
                </button>
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function ProfileSetup({ auth, onComplete }) {
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [description, setDescription] = useState("");

  return (
    <div className="min-h-screen bg-[#f6f8fc] px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center gap-3">
          <div className="rounded-2xl bg-slate-950 p-3 text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-indigo-700">
              Account setup
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-950">
              Tell us about your workspace
            </h1>
          </div>
        </div>

        <div className="rounded-[30px] border border-slate-200 bg-white p-6 shadow-[0_20px_70px_rgba(15,23,42,0.08)]">
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-4 text-sm text-indigo-800">
            Signed in with <strong>{auth.provider}</strong> as{" "}
            <strong>{auth.email}</strong>
          </div>

          <div className="mt-6 space-y-5">
            <Field
              label="Full name"
              placeholder="Shola SocketFi"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Field
              label="Company or team name"
              placeholder="SocketFi Labs"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
            <TextArea
              label="What are you building?"
              hint="Optional"
              placeholder="A short description of your app, team, or integration."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <Button
              className="w-full"
              disabled={!name || !company}
              onClick={() =>
                onComplete({
                  name,
                  company,
                  description,
                  email: auth.email,
                  provider: auth.provider,
                })
              }
            >
              Continue to portal
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Sidebar({ current, setCurrent, onLogout }) {
  const items = [
    ["projects", "Projects", Code2],
    ["overview", "Overview", LayoutDashboard],
    ["analytics", "Analytics", Globe],
    ["billing", "Billing", Clipboard],
    ["settings", "Settings", Settings],
  ];

  return (
    <aside className="hidden min-h-screen w-72 border-r border-slate-200 bg-white px-4 py-5 lg:block">
      <div className="flex items-center gap-3 px-2">
        <div className="rounded-2xl bg-slate-950 p-2.5 text-white">
          <Wallet className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-950">SocketFi</p>
          <p className="text-xs text-slate-500">Developer Portal</p>
        </div>
      </div>

      <nav className="mt-8 space-y-1">
        {items.map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setCurrent(key)}
            className={cn(
              "flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold transition",
              current === key
                ? "bg-slate-950 text-white"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </nav>

      <button
        onClick={onLogout}
        className="absolute bottom-5 flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold text-slate-500 hover:bg-slate-100"
      >
        <LogOut className="h-4 w-4" />
        Sign out
      </button>
    </aside>
  );
}

function AppTypeOption({
  value,
  selected,
  icon: Icon,
  title,
  description,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={() => onClick(value)}
      className={cn(
        "flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition",
        selected
          ? "border-indigo-200 bg-indigo-50 ring-4 ring-indigo-100"
          : "border-slate-200 bg-white hover:bg-slate-50"
      )}
    >
      <div
        className={cn(
          "rounded-2xl p-3",
          selected ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600"
        )}
      >
        <Icon className="h-5 w-5" />
      </div>

      <div className="flex-1">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-slate-900">{title}</p>
          {selected ? <Check className="h-4 w-4 text-indigo-600" /> : null}
        </div>
        <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
      </div>
    </button>
  );
}

function SlimProjectCard({ project, onOpen }) {
  const isReactNative = project.appType === "react-native";

  return (
    <button
      onClick={() => onOpen(project.id)}
      className="group w-full rounded-[24px] border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-[1px] hover:border-indigo-200 hover:shadow-[0_16px_50px_rgba(15,23,42,0.08)]"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <div className="rounded-2xl bg-indigo-50 p-3 text-indigo-600 ring-1 ring-indigo-100">
            {isReactNative ? (
              <Smartphone className="h-5 w-5" />
            ) : (
              <Code2 className="h-5 w-5" />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-semibold text-slate-950">
                {project.name}
              </h3>

              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
                Live
              </span>

              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-100">
                {isReactNative ? "React Native" : "React"}
              </span>
            </div>

            <p className="mt-1 truncate text-sm text-slate-500">
              {project.identifier}
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:min-w-[520px] md:grid-cols-[1fr_1fr_auto] md:items-center">
          <div className="rounded-2xl bg-slate-50 px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Client ID
            </p>
            <p className="mt-1 truncate text-sm font-semibold text-slate-800">
              {maskKey(project.clientId)}
            </p>
          </div>

          <div className="rounded-2xl bg-slate-50 px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Domains
            </p>
            <p className="mt-1 truncate text-sm font-medium text-slate-700">
              {project.domains || "Any domain during development"}
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 text-sm font-semibold text-indigo-700">
            Open
            <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </div>
        </div>
      </div>
    </button>
  );
}

function ProjectDetail({
  project,
  onBack,
  onUpdate,
  onRegenerateSecret,
  onRegenerateKeys,
}) {
  const [draft, setDraft] = useState(project);
  const [showClientId, setShowClientId] = useState(false);
  const [regenerate, setRegenerate] = useState(null);

  function save() {
    onUpdate(draft);
  }

  return (
    <div>
      <button
        onClick={onBack}
        className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-950"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to projects
      </button>

      <section className="relative overflow-hidden rounded-[32px] border border-slate-200 bg-[linear-gradient(135deg,#ffffff_0%,#eef4ff_100%)] p-6 shadow-sm">
        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-indigo-300/30 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-100">
              <BadgeCheck className="h-3.5 w-3.5" />
              Live project
            </div>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950">
              {project.name}
            </h2>
            <p className="mt-2 text-sm text-slate-600">{project.identifier}</p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="secondary" onClick={() => setRegenerate("secret")}>
              <RefreshCcw className="h-4 w-4" />
              Regenerate secret
            </Button>
            <Button variant="danger" onClick={() => setRegenerate("keys")}>
              <RefreshCcw className="h-4 w-4" />
              Regenerate keys
            </Button>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_0.85fr]">
        <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-950">
            Project settings
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Update basic project configuration.
          </p>

          <div className="mt-6 space-y-5">
            <Field
              label="Project name"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
            <Field
              label="Project identifier"
              value={draft.identifier}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  identifier: e.target.value.toLowerCase().replace(/\s+/g, "-"),
                })
              }
            />
            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-slate-800">
                  App type
                </span>
                <span className="text-xs text-slate-400">Required</span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <AppTypeOption
                  value="react"
                  selected={draft.appType === "react"}
                  icon={Code2}
                  title="React app"
                  description="Web app using SocketFi React SDK."
                  onClick={(value) => setDraft({ ...draft, appType: value })}
                />

                <AppTypeOption
                  value="react-native"
                  selected={draft.appType === "react-native"}
                  icon={Smartphone}
                  title="React Native"
                  description="Mobile app using SocketFi React Native SDK."
                  onClick={(value) => setDraft({ ...draft, appType: value })}
                />
              </div>
            </div>
            <Field
              label="Allowed domains"
              hint="Comma separated"
              placeholder="https://app.example.com, http://localhost:3000"
              value={draft.domains}
              onChange={(e) => setDraft({ ...draft, domains: e.target.value })}
            />
            <TextArea
              label="Description"
              hint="Optional"
              value={draft.description}
              onChange={(e) =>
                setDraft({ ...draft, description: e.target.value })
              }
            />

            <Button onClick={save}>
              Save changes
              <Check className="h-4 w-4" />
            </Button>
          </div>
        </section>

        <section className="space-y-5">
          <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-950">
              Client credentials
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Use these credentials to integrate SocketFi.
            </p>

            <div className="mt-5 space-y-4">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Client ID
                </p>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <code className="truncate text-sm font-semibold text-slate-900">
                    {showClientId
                      ? project.clientId
                      : maskKey(project.clientId)}
                  </code>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      onClick={() => setShowClientId(!showClientId)}
                      className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500"
                    >
                      {showClientId ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                    <CopyButton value={project.clientId} />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Client secret
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  ••••••••••••••••••••{project.secretLast4}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Hidden after creation. Regenerate to create a new one.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[28px] border border-amber-200 bg-amber-50 p-6">
            <h3 className="text-lg font-semibold text-amber-950">
              Key rotation
            </h3>
            <p className="mt-2 text-sm leading-6 text-amber-800">
              Regenerating a secret automatically revokes the previous secret.
              Regenerating keys creates a new client ID and secret, and the
              previous pair will stop working.
            </p>
          </div>
        </section>
      </div>

      {regenerate ? (
        <RegenerateModal
          type={regenerate}
          project={project}
          onClose={() => setRegenerate(null)}
          onRegenerateSecret={onRegenerateSecret}
          onRegenerateKeys={onRegenerateKeys}
        />
      ) : null}
    </div>
  );
}

function RegenerateModal({
  type,
  project,
  onClose,
  onRegenerateSecret,
  onRegenerateKeys,
}) {
  const [created, setCreated] = useState(null);
  const [confirmed, setConfirmed] = useState(false);

  function proceed() {
    const secret = makeSecret();

    if (type === "secret") {
      onRegenerateSecret(project.id, secret);
      setCreated({ clientId: project.clientId, secret });
      return;
    }

    const clientId = randomId("sf_client_live");
    onRegenerateKeys(project.id, clientId, secret);
    setCreated({ clientId, secret });
  }

  if (created) {
    return (
      <ModalShell onClose={onClose} blockClose={!confirmed}>
        <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-100">
          Save this client secret now. For security, it will not be shown again.
        </div>

        <div className="mt-5 space-y-4">
          <SecretBox label="Client ID" value={created.clientId} />
          <SecretBox label="Client secret" value={created.secret} danger />

          <label className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-1"
            />
            <span className="text-sm leading-6 text-slate-600">
              I have copied and stored this client secret securely.
            </span>
          </label>

          <Button className="w-full" disabled={!confirmed} onClick={onClose}>
            Done
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </ModalShell>
    );
  }

  return (
    <ModalShell onClose={onClose}>
      <div className="rounded-2xl bg-rose-50 p-4 text-sm leading-6 text-rose-800 ring-1 ring-rose-100">
        {type === "secret"
          ? "Regenerating this client secret will automatically revoke the previous secret. Any backend using the old secret will stop working."
          : "Regenerating keys will create a new client ID and client secret. The previous client ID and secret will be automatically revoked."}
      </div>

      <div className="mt-6">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-950">
          {type === "secret"
            ? "Regenerate client secret?"
            : "Regenerate client keys?"}
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          This action should be used when a key may have been exposed or when
          rotating credentials as part of your security process.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button variant="danger" className="flex-1" onClick={proceed}>
            Yes, regenerate
            <RefreshCcw className="h-4 w-4" />
          </Button>
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </ModalShell>
  );
}

function SecretBox({ label, value, danger }) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-4",
        danger ? "border-rose-200 bg-rose-50" : "border-slate-200 bg-slate-50"
      )}
    >
      <p
        className={cn(
          "text-xs font-semibold uppercase tracking-[0.14em]",
          danger ? "text-rose-400" : "text-slate-400"
        )}
      >
        {label}
      </p>
      <div className="mt-2 flex items-center justify-between gap-3">
        <code
          className={cn(
            "truncate text-sm font-semibold",
            danger ? "text-rose-900" : "text-slate-900"
          )}
        >
          {value}
        </code>
        <CopyButton value={value} />
      </div>
    </div>
  );
}

function CreateProjectModal({ onClose, onCreate, remaining }) {
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [domains, setDomains] = useState("");
  const [appType, setAppType] = useState("react");
  const [created, setCreated] = useState(null);
  const [confirmed, setConfirmed] = useState(false);

  function create() {
    const secret = makeSecret();

    const project = {
      id: randomId("sf_proj"),
      name,
      identifier,
      domains,
      appType,
      description: "",
      clientId: randomId("sf_client_live"),
      secretLast4: secret.slice(-4),
      createdAt: new Date().toISOString(),
    };

    setCreated({ project, secret });
    onCreate(project);
  }

  if (created) {
    return (
      <ModalShell onClose={onClose} blockClose={!confirmed}>
        <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-100">
          Save this client secret now. For security, it will not be shown again.
        </div>

        <div className="mt-5 space-y-4">
          <SecretBox label="Client ID" value={created.project.clientId} />
          <SecretBox label="Client secret" value={created.secret} danger />

          <label className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-1"
            />
            <span className="text-sm leading-6 text-slate-600">
              I have copied and stored this client secret securely.
            </span>
          </label>

          <Button className="w-full" disabled={!confirmed} onClick={onClose}>
            Open project dashboard
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </ModalShell>
    );
  }

  return (
    <ModalShell onClose={onClose}>
      <div>
        <p className="text-sm font-semibold text-indigo-700">New project</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
          Create a SocketFi project
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          You can create {remaining} more project{remaining === 1 ? "" : "s"} on
          this plan.
        </p>
      </div>

      <div className="mt-6 space-y-5">
        <Field
          label="Project name"
          placeholder="Contribute App"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <Field
          label="Project identifier"
          hint="Lowercase, unique"
          placeholder="contribute-app"
          value={identifier}
          onChange={(e) =>
            setIdentifier(e.target.value.toLowerCase().replace(/\s+/g, "-"))
          }
        />

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-slate-800">
              App type
            </span>
            <span className="text-xs text-slate-400">Required</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <AppTypeOption
              value="react"
              selected={appType === "react"}
              icon={Code2}
              title="React app"
              description="Web app using SocketFi React SDK."
              onClick={setAppType}
            />

            <AppTypeOption
              value="react-native"
              selected={appType === "react-native"}
              icon={Smartphone}
              title="React Native"
              description="Mobile app using SocketFi React Native SDK."
              onClick={setAppType}
            />
          </div>
        </div>

        <Field
          label="Allowed domains"
          hint="Optional"
          placeholder="https://contribute.fi, http://localhost:3000"
          value={domains}
          onChange={(e) => setDomains(e.target.value)}
        />

        <Button
          className="w-full"
          disabled={!name || !identifier || !appType}
          onClick={create}
        >
          Generate client credentials
          <KeyRound className="h-4 w-4" />
        </Button>
      </div>
    </ModalShell>
  );
}

function ModalShell({ children, onClose, blockClose = false }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 px-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-[30px] border border-slate-200 bg-white p-6 shadow-[0_30px_100px_rgba(15,23,42,0.3)]">
        <div className="flex justify-end">
          <button
            disabled={blockClose}
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 disabled:opacity-30"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white/80 px-5 py-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-lg font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function Dashboard({ user, onLogout }) {
  const defaultProject = useMemo(() => {
    const secret = makeSecret();
    return {
      id: randomId("sf_proj"),
      name: "My First Project",
      identifier: "my-first-project",
      domains: "http://localhost:3000",
      appType: "react",
      description: "Default SocketFi project.",
      clientId: randomId("sf_client_live"),
      secretLast4: secret.slice(-4),
      createdAt: new Date().toISOString(),
    };
  }, []);

  const [current, setCurrent] = useState("projects");
  const [projects, setProjects] = useState([defaultProject]);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const maxProjects = 4;
  const remaining = maxProjects - projects.length;
  const selectedProject = projects.find(
    (project) => project.id === selectedProjectId
  );

  function updateProject(updated) {
    setProjects((prev) =>
      prev.map((project) => (project.id === updated.id ? updated : project))
    );
  }

  function regenerateSecret(projectId, secret) {
    setProjects((prev) =>
      prev.map((project) =>
        project.id === projectId
          ? {
              ...project,
              secretLast4: secret.slice(-4),
            }
          : project
      )
    );
  }

  function regenerateKeys(projectId, clientId, secret) {
    setProjects((prev) =>
      prev.map((project) =>
        project.id === projectId
          ? {
              ...project,
              clientId,
              secretLast4: secret.slice(-4),
            }
          : project
      )
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f8fc] text-slate-900 lg:flex">
      <Sidebar current={current} setCurrent={setCurrent} onLogout={onLogout} />

      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/80 px-4 py-4 backdrop-blur lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-slate-500">developer.socket.fi</p>
              <h1 className="text-xl font-semibold tracking-tight text-slate-950">
                {selectedProject ? selectedProject.name : "Projects"}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 sm:block">
                {user.company}
              </div>
              {!selectedProject && (
                <Button
                  disabled={remaining <= 0}
                  onClick={() => setModalOpen(true)}
                >
                  <Plus className="h-4 w-4" />
                  Create project
                </Button>
              )}
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
          {selectedProject ? (
            <ProjectDetail
              project={selectedProject}
              onBack={() => setSelectedProjectId(null)}
              onUpdate={updateProject}
              onRegenerateSecret={regenerateSecret}
              onRegenerateKeys={regenerateKeys}
            />
          ) : (
            <>
              <section className="relative overflow-hidden rounded-[32px] border border-slate-200 bg-[linear-gradient(135deg,#ffffff_0%,#eef4ff_100%)] p-6 shadow-sm">
                <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-indigo-300/30 blur-3xl" />
                <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                  <div>
                    <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-100">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      Developer workspace
                    </div>
                    <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950">
                      Welcome, {user.name}
                    </h2>
                    <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">
                      Manage client credentials, allowed domains, app
                      environments, and SocketFi integration settings.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <Stat
                      label="Projects"
                      value={`${projects.length}/${maxProjects}`}
                    />
                    <Stat label="Environment" value="Live" />
                    <Stat label="Auth" value={user.provider} />
                  </div>
                </div>
              </section>

              <section className="mt-8">
                <div className="mb-4 flex items-end justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-950">
                      Your projects
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Slim project cards are better here because this page will
                      scale better once analytics, domains, status, and usage
                      are added.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {projects.map((project) => (
                    <SlimProjectCard
                      key={project.id}
                      project={project}
                      onOpen={setSelectedProjectId}
                    />
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      </main>

      {modalOpen ? (
        <CreateProjectModal
          remaining={remaining}
          onClose={() => setModalOpen(false)}
          onCreate={(project) => setProjects((prev) => [project, ...prev])}
        />
      ) : null}
    </div>
  );
}

export default function DevelopersPortal() {
  const [step, setStep] = useState("auth");
  const [auth, setAuth] = useState(null);
  const [user, setUser] = useState(null);

  function handleAuth(data) {
    setAuth(data);
    setStep("profile");
  }

  function handleProfile(profile) {
    setUser(profile);
    setStep("dashboard");
  }

  function logout() {
    setAuth(null);
    setUser(null);
    setStep("auth");
  }

  if (step === "profile") {
    return <ProfileSetup auth={auth} onComplete={handleProfile} />;
  }

  if (step === "dashboard") {
    return <Dashboard user={user} onLogout={logout} />;
  }

  return <AuthScreen onAuth={handleAuth} />;
}
