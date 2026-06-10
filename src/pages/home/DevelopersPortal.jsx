import { useEffect, useMemo, useState } from "react";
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
  Smartphone,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { Google } from "iconsax-react";
import { BsGithub } from "react-icons/bs";

const API_BASE_URL =
  import.meta?.env?.VITE_API_URL ?? "https://console-api.socket.fi/api/v1";

const ACCESS_TOKEN_KEY = "socketfi_dev_portal_access_token";
const REFRESH_TOKEN_KEY = "socketfi_dev_portal_refresh_token";

function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

function maskKey(key) {
  if (!key) return "••••••••";
  return `${key.slice(0, 14)}••••••••••••${key.slice(-6)}`;
}

function getStoredSession() {
  return {
    accessToken: localStorage.getItem(ACCESS_TOKEN_KEY),
    refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
  };
}

function storeSession({ accessToken, refreshToken }) {
  if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

function clearSession() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

async function apiRequest(path, options = {}) {
  const { accessToken, body, headers, ...rest } = options;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (response.status === 204) return null;

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      payload?.error?.message ||
      payload?.message ||
      `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return payload?.data ?? payload;
}

function normalizeAccount(account) {
  return {
    id: account.id,
    email: account.email,
    name: account.fullName || account.email,
    company: account.companyName || "SocketFi workspace",
    description: account.description || "",
    provider: "email",
    status: account.status,
    onboardingComplete: account.onboardingComplete,
    createdAt: account.createdAt,
    updatedAt: account.updatedAt,
  };
}

function Button({ children, className, variant = "primary", ...props }) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" &&
          "bg-slate-950 text-white shadow-[0_14px_30px_rgba(15,23,42,0.14)] hover:bg-slate-800",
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

function Alert({ type = "error", children }) {
  const styles = {
    error: "border-rose-100 bg-rose-50 text-rose-700",
    success: "border-emerald-100 bg-emerald-50 text-emerald-700",
    info: "border-indigo-100 bg-indigo-50 text-indigo-700",
    warning: "border-amber-100 bg-amber-50 text-amber-800",
  };

  return (
    <div
      className={cn("rounded-2xl border p-4 text-sm leading-6", styles[type])}
    >
      {children}
    </div>
  );
}

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(value || "");
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }

  return (
    <button
      onClick={copy}
      disabled={!value}
      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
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

function GithubMark() {
  return (
    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-950 text-[10px] font-bold text-white">
      GH
    </div>
  );
}

function AuthScreen({ onLogin, onNeedsOnboarding }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendOtp() {
    try {
      setError("");
      setLoading(true);
      await apiRequest("/auth/send-otp", {
        method: "POST",
        body: { email },
      });
      setOtpSent(true);
      setOtp("");
    } catch (err) {
      setError(err.message || "Failed to send code");
    } finally {
      setLoading(false);
    }
  }

  async function resendOtp() {
    try {
      setError("");
      setLoading(true);
      await apiRequest("/auth/otp/resend", {
        method: "POST",
        body: { email },
      });
    } catch (err) {
      setError(err.message || "Failed to resend code");
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp() {
    try {
      setError("");
      setLoading(true);

      const data = await apiRequest("/auth/verify-otp", {
        method: "POST",
        body: { email, otp },
      });

      storeSession({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });

      const user = normalizeAccount(data.account);

      if (user.onboardingComplete) {
        onLogin({
          user,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        });
      } else {
        onNeedsOnboarding(data);
      }
    } catch (err) {
      setError(err.message || "Verification failed");
    } finally {
      setLoading(false);
    }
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

          <h1 className="mt-6 text-4xl font-semibold leading-[1.03] tracking-tight text-slate-950 sm:text-6xl ">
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
                <Button variant="secondary" disabled title="Add OAuth later">
                  <Google />
                  Continue with Google
                </Button>
                <Button variant="secondary" disabled title="Add OAuth later">
                  <BsGithub />
                  Continue with GitHub
                </Button>
              </div>

              <div className="my-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-xs font-medium text-slate-400">or</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <div className="space-y-4">
                {error ? <Alert>{error}</Alert> : null}

                <Field
                  label="Email address"
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setOtpSent(false);
                    setError("");
                  }}
                />

                {otpSent ? (
                  <Field
                    label="Enter verification code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="000000"
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                  />
                ) : null}

                {otpSent ? (
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setOtpSent(false);
                        setOtp("");
                        setError("");
                      }}
                      className="font-medium text-indigo-700 hover:text-indigo-800 disabled:opacity-50"
                    >
                      Change email address
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={resendOtp}
                      className="font-medium text-slate-500 hover:text-slate-700 disabled:opacity-50"
                    >
                      Resend code
                    </button>
                  </div>
                ) : null}

                <Button
                  className="w-full"
                  disabled={
                    loading || !email || (otpSent ? otp.length !== 6 : false)
                  }
                  onClick={otpSent ? verifyOtp : sendOtp}
                >
                  {loading
                    ? "Please wait..."
                    : otpSent
                    ? "Verify"
                    : "Send code"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>

              <p className="mt-6 text-center text-sm text-slate-500">
                {mode === "signup"
                  ? "Already have an account?"
                  : "New to SocketFi?"}{" "}
                <button
                  onClick={() => {
                    setError("");
                    setOtpSent(false);
                    setOtp("");
                    setMode(mode === "signup" ? "login" : "signup");
                  }}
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

function ProfileSetup({ signupDraft, accessToken, onComplete, onBack }) {
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function saveProfile() {
    try {
      setError("");
      setLoading(true);

      await apiRequest("/auth/register", {
        method: "POST",
        accessToken,
        body: {
          fullName: name,
          companyName: company,
          description,
        },
      });

      onComplete({ name, company, description });
    } catch (err) {
      setError(err.message || "Profile setup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f8fc] px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-2xl">
        <button
          onClick={onBack}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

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
            Setting up profile for <strong>{signupDraft.email}</strong>
          </div>

          <div className="mt-6 space-y-5">
            {error ? <Alert>{error}</Alert> : null}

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
              disabled={!name || !company || loading}
              onClick={saveProfile}
            >
              {loading ? "Saving..." : "Complete setup"}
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
                {project.status || "live"}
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
  accessToken,
  onBack,
  onUpdate,
  onArchive,
  onRegenerateSecret,
  onRegenerateKeys,
}) {
  const [draft, setDraft] = useState(project);
  const [showClientId, setShowClientId] = useState(false);
  const [regenerate, setRegenerate] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    setDraft(project);
  }, [project]);

  async function save() {
    try {
      setError("");
      setSuccess("");
      setSaving(true);

      const data = await apiRequest(`/projects/${project.id}`, {
        method: "PATCH",
        accessToken,
        body: {
          name: draft.name,
          identifier: draft.identifier,
          appType: draft.appType,
          domains: draft.domains,
          description: draft.description,
        },
      });

      onUpdate(data.project);
      setSuccess("Project settings saved.");
    } catch (err) {
      setError(err.message || "Could not save project");
    } finally {
      setSaving(false);
    }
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
              {project.status || "live"} project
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
            {error ? <Alert>{error}</Alert> : null}
            {success ? <Alert type="success">{success}</Alert> : null}

            <Field
              label="Project name"
              value={draft.name || ""}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
            <Field
              label="Project identifier"
              value={draft.identifier || ""}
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
              value={draft.domains || ""}
              onChange={(e) => setDraft({ ...draft, domains: e.target.value })}
            />
            <TextArea
              label="Description"
              hint="Optional"
              value={draft.description || ""}
              onChange={(e) =>
                setDraft({ ...draft, description: e.target.value })
              }
            />

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button disabled={saving} onClick={save}>
                {saving ? "Saving..." : "Save changes"}
                <Check className="h-4 w-4" />
              </Button>
              <Button variant="danger" onClick={() => onArchive(project.id)}>
                <Trash2 className="h-4 w-4" />
                Archive project
              </Button>
            </div>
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
                  ••••••••••••••••••••{project.secretLast4 || "----"}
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
              Regenerating a secret automatically replaces the previous secret.
              Regenerating keys revokes the previous pair and creates a new
              client ID and secret.
            </p>
          </div>
        </section>
      </div>

      {regenerate ? (
        <RegenerateModal
          type={regenerate}
          project={project}
          accessToken={accessToken}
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
  accessToken,
  onClose,
  onRegenerateSecret,
  onRegenerateKeys,
}) {
  const [created, setCreated] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function proceed() {
    try {
      setError("");
      setLoading(true);

      const path =
        type === "secret"
          ? `/projects/${project.id}/credentials/rotate-secret`
          : `/projects/${project.id}/credentials/rotate-keys`;

      const credentials = await apiRequest(path, {
        method: "POST",
        accessToken,
      });

      if (type === "secret") {
        onRegenerateSecret(project.id, credentials);
      } else {
        onRegenerateKeys(project.id, credentials);
      }

      setCreated(credentials);
    } catch (err) {
      setError(err.message || "Could not regenerate credentials");
    } finally {
      setLoading(false);
    }
  }

  if (created) {
    return (
      <ModalShell onClose={onClose} blockClose={!confirmed}>
        <Alert type="warning">
          Save this client secret now. For security, it will not be shown again.
        </Alert>

        <div className="mt-5 space-y-4">
          <SecretBox label="Client ID" value={created.clientId} />
          <SecretBox
            label="Client secret"
            value={created.clientSecret}
            danger
          />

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
      <Alert type="error">
        {type === "secret"
          ? "Regenerating this client secret will replace the previous secret. Any backend using the old secret will stop working."
          : "Regenerating keys will create a new client ID and client secret. The previous client ID and secret will be automatically revoked."}
      </Alert>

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

        {error ? (
          <div className="mt-4">
            <Alert>{error}</Alert>
          </div>
        ) : null}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button
            variant="danger"
            className="flex-1"
            disabled={loading}
            onClick={proceed}
          >
            {loading ? "Regenerating..." : "Yes, regenerate"}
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

function CreateProjectModal({ onClose, onCreate, remaining, accessToken }) {
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [domains, setDomains] = useState("");
  const [appType, setAppType] = useState("react");
  const [created, setCreated] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function create() {
    try {
      setError("");
      setLoading(true);

      const data = await apiRequest("/projects", {
        method: "POST",
        accessToken,
        body: {
          name,
          identifier,
          domains,
          appType,
          description: "",
        },
      });

      setCreated({ project: data.project, clientSecret: data.clientSecret });
      onCreate(data.project);
    } catch (err) {
      setError(err.message || "Could not create project");
    } finally {
      setLoading(false);
    }
  }

  if (created) {
    return (
      <ModalShell onClose={onClose} blockClose={!confirmed}>
        <Alert type="warning">
          Save this client secret now. For security, it will not be shown again.
        </Alert>

        <div className="mt-5 space-y-4">
          <SecretBox label="Client ID" value={created.project.clientId} />
          <SecretBox
            label="Client secret"
            value={created.clientSecret}
            danger
          />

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
        {error ? <Alert>{error}</Alert> : null}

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
          disabled={!name || !identifier || !appType || loading}
          onClick={create}
        >
          {loading
            ? "Generating credentials..."
            : "Generate client credentials"}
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

function PlaceholderPage({ title, description, icon: Icon }) {
  return (
    <section className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm">
      <div className="rounded-2xl bg-indigo-50 p-3 text-indigo-600 ring-1 ring-indigo-100 w-fit">
        <Icon className="h-5 w-5" />
      </div>
      <h2 className="mt-5 text-2xl font-semibold tracking-tight text-slate-950">
        {title}
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">
        {description}
      </p>
    </section>
  );
}

function Dashboard({ user, accessToken, refreshToken, onLogout }) {
  const [current, setCurrent] = useState("projects");
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const maxProjects = 4;
  const remaining = maxProjects - projects.length;
  const selectedProject = projects.find(
    (project) => project.id === selectedProjectId
  );

  async function loadProjects() {
    try {
      setError("");
      setLoading(true);
      const data = await apiRequest("/projects", {
        method: "GET",
        accessToken,
      });
      setProjects(data.projects || []);
    } catch (err) {
      setError(err.message || "Could not load projects");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, [accessToken]);

  function updateProject(updated) {
    setProjects((prev) =>
      prev.map((project) => (project.id === updated.id ? updated : project))
    );
  }

  function addProject(project) {
    setProjects((prev) => [project, ...prev]);
    setSelectedProjectId(project.id);
  }

  function regenerateSecret(projectId, credentials) {
    setProjects((prev) =>
      prev.map((project) =>
        project.id === projectId
          ? {
              ...project,
              clientId: credentials.clientId,
              secretLast4: credentials.secretLast4,
            }
          : project
      )
    );
  }

  function regenerateKeys(projectId, credentials) {
    setProjects((prev) =>
      prev.map((project) =>
        project.id === projectId
          ? {
              ...project,
              clientId: credentials.clientId,
              secretLast4: credentials.secretLast4,
            }
          : project
      )
    );
  }

  async function archiveProject(projectId) {
    const confirmed = window.confirm(
      "Archive this project? It will be removed from your active project list."
    );
    if (!confirmed) return;

    try {
      await apiRequest(`/projects/${projectId}`, {
        method: "DELETE",
        accessToken,
      });
      setProjects((prev) => prev.filter((project) => project.id !== projectId));
      setSelectedProjectId(null);
    } catch (err) {
      alert(err.message || "Could not archive project");
    }
  }

  async function logout() {
    try {
      if (refreshToken) {
        await apiRequest("/auth/logout", {
          method: "POST",
          body: { refreshToken },
        });
      }
    } catch {
      // Still clear local session if the server-side token is already invalid.
    } finally {
      clearSession();
      onLogout();
    }
  }

  const content = useMemo(() => {
    if (selectedProject) {
      return (
        <ProjectDetail
          project={selectedProject}
          accessToken={accessToken}
          onBack={() => setSelectedProjectId(null)}
          onUpdate={updateProject}
          onArchive={archiveProject}
          onRegenerateSecret={regenerateSecret}
          onRegenerateKeys={regenerateKeys}
        />
      );
    }

    if (current === "overview") {
      return (
        <PlaceholderPage
          title="Overview"
          description="Project usage summaries, recent activity, SDK adoption, and wallet onboarding metrics can be added here next."
          icon={LayoutDashboard}
        />
      );
    }

    if (current === "analytics") {
      return (
        <PlaceholderPage
          title="Analytics"
          description="Track project signups, authentication attempts, transaction requests, and integration health once analytics events are wired in."
          icon={Globe}
        />
      );
    }

    if (current === "billing") {
      return (
        <PlaceholderPage
          title="Billing"
          description="Plan limits, subscription billing, usage-based pricing, and invoices can live here when SocketFi billing is ready."
          icon={Clipboard}
        />
      );
    }

    if (current === "settings") {
      return (
        <PlaceholderPage
          title="Settings"
          description="Workspace profile, team members, security settings, and organization controls can be added here."
          icon={Settings}
        />
      );
    }

    return (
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
                Manage client credentials, allowed domains, app environments,
                and SocketFi integration settings.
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
                Create and manage SocketFi integrations backed by your API.
              </p>
            </div>
          </div>

          {loading ? (
            <div className="rounded-[24px] border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-sm">
              Loading projects...
            </div>
          ) : error ? (
            <Alert>{error}</Alert>
          ) : projects.length === 0 ? (
            <div className="rounded-[28px] border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                <Plus className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-950">
                Create your first project
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Generate a client ID and secret for your React or React Native
                integration.
              </p>
              <Button className="mt-5" onClick={() => setModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Create project
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {projects.map((project) => (
                <SlimProjectCard
                  key={project.id}
                  project={project}
                  onOpen={setSelectedProjectId}
                />
              ))}
            </div>
          )}
        </section>
      </>
    );
  }, [
    accessToken,
    current,
    error,
    loading,
    projects,
    selectedProject,
    user.name,
    user.provider,
  ]);

  return (
    <div className="min-h-screen bg-[#f6f8fc] text-slate-900 lg:flex">
      <Sidebar current={current} setCurrent={setCurrent} onLogout={logout} />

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
              {!selectedProject && current === "projects" && (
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

        <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8">{content}</div>
      </main>

      {modalOpen ? (
        <CreateProjectModal
          remaining={remaining}
          accessToken={accessToken}
          onClose={() => setModalOpen(false)}
          onCreate={addProject}
        />
      ) : null}
    </div>
  );
}

export default function DevelopersPortal() {
  const [step, setStep] = useState("loading");
  const [signupDraft, setSignupDraft] = useState(null);
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [refreshToken, setRefreshToken] = useState(null);

  useEffect(() => {
    async function bootstrap() {
      const stored = getStoredSession();

      if (!stored.accessToken) {
        setStep("auth");
        return;
      }

      try {
        const data = await apiRequest("/auth/me", {
          method: "GET",
          accessToken: stored.accessToken,
        });

        setUser(normalizeAccount(data.account));
        setAccessToken(stored.accessToken);
        setRefreshToken(stored.refreshToken);
        setStep("dashboard");
      } catch {
        clearSession();
        setStep("auth");
      }
    }

    bootstrap();
  }, []);

  function handleAuthenticatedSession(session) {
    setUser(session.user);
    setAccessToken(session.accessToken);
    setRefreshToken(session.refreshToken);
    setSignupDraft(null);
    setStep("dashboard");
  }

  function handleNeedsOnboarding(data) {
    setAccessToken(data.accessToken);
    setRefreshToken(data.refreshToken);
    setUser(normalizeAccount(data.account));
    setSignupDraft({ email: data.account?.email });
    setStep("profile");
  }

  function handleProfileComplete(profileData) {
    setUser((prev) => ({
      ...prev,
      name: profileData.name || prev?.name,
      company: profileData.company || prev?.company,
      description: profileData.description || prev?.description,
      onboardingComplete: true,
    }));
    setSignupDraft(null);
    setStep("dashboard");
  }

  function logout() {
    setUser(null);
    setAccessToken(null);
    setRefreshToken(null);
    setSignupDraft(null);
    setStep("auth");
  }

  if (step === "loading") {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f6f8fc] px-4 text-slate-900">
        <div className="rounded-[30px] border border-slate-200 bg-white p-6 text-center shadow-[0_20px_70px_rgba(15,23,42,0.08)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-white">
            <Wallet className="h-5 w-5" />
          </div>
          <p className="mt-4 text-sm font-semibold text-slate-950">
            Loading SocketFi portal...
          </p>
        </div>
      </div>
    );
  }

  if (step === "profile") {
    return (
      <ProfileSetup
        signupDraft={signupDraft}
        accessToken={accessToken}
        onBack={() => setStep("auth")}
        onComplete={handleProfileComplete}
      />
    );
  }

  if (step === "dashboard") {
    return (
      <Dashboard
        user={user}
        accessToken={accessToken}
        refreshToken={refreshToken}
        onLogout={logout}
      />
    );
  }

  return (
    <AuthScreen
      onLogin={handleAuthenticatedSession}
      onNeedsOnboarding={handleNeedsOnboarding}
    />
  );
}
