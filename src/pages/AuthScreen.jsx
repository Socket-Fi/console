import { useState } from "react";
import { ArrowRight, KeyRound, Layers3, LockKeyhole, ShieldCheck, Wallet } from "lucide-react";
import { BsGithub } from "react-icons/bs";
import { apiRequest } from "../lib/api";
import { normalizeAccount, storeSession } from "../lib/auth";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import GoogleIcon from "../components/portal/GoogleIcon";

export default function AuthScreen({ onLogin, onNeedsOnboarding }) {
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
      await apiRequest("/auth/send-otp", { method: "POST", body: { email } });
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
      await apiRequest("/auth/otp/resend", { method: "POST", body: { email } });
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

      storeSession({ accessToken: data.accessToken, refreshToken: data.refreshToken });
      const user = normalizeAccount(data.account);

      if (user.onboardingComplete) {
        onLogin({ user, accessToken: data.accessToken, refreshToken: data.refreshToken });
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
    <div className="min-h-screen bg-[#f4f6fb] text-slate-900">
      <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-5 py-10 lg:grid-cols-[1fr_440px]">
        <section className="hidden lg:block">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-4 py-2 text-sm font-semibold text-[#2f5be8] shadow-sm">
            <Wallet className="h-4 w-4" /> SocketFi Developer Portal
          </div>
          <h1 className="mt-7 max-w-2xl text-5xl font-semibold tracking-tight text-slate-950">
            Build embedded smart wallets with clean developer tooling.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-8 text-slate-600">
            Create projects, manage credentials, configure domains, and ship SocketFi integrations from one workspace.
          </p>
          <div className="mt-8 grid max-w-xl grid-cols-3 gap-3">
            {[["Passkeys", ShieldCheck], ["API keys", KeyRound], ["Projects", Layers3]].map(([label, Icon]) => (
              <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <Icon className="h-5 w-5 text-[#2f5be8]" />
                <p className="mt-3 text-sm font-semibold text-slate-800">{label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-md">
          <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_24px_80px_rgba(15,23,42,0.10)]">
            <div className="flex items-start justify-between gap-6">
              <div>
                <p className="text-sm font-semibold text-[#2f5be8]">SocketFi Console</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                  {mode === "signup" ? "Create your account" : "Welcome back"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {mode === "signup" ? "Start building with SocketFi in minutes." : "Sign in to manage your projects and API keys."}
                </p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-white">
                <LockKeyhole className="h-5 w-5" />
              </div>
            </div>

            <div className="mt-7 grid gap-3">
              <Button variant="secondary" disabled title="Google OAuth coming soon" className="w-full justify-center">
                <GoogleIcon /> Continue with Google
              </Button>
              <Button variant="secondary" disabled title="GitHub OAuth coming soon" className="w-full justify-center">
                <BsGithub className="h-5 w-5 text-slate-950" /> Continue with GitHub
              </Button>
            </div>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Email</span>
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
                  label="Verification code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                />
              ) : null}

              {otpSent ? (
                <div className="flex items-center justify-between gap-3 text-sm">
                  <button type="button" disabled={loading} onClick={() => { setOtpSent(false); setOtp(""); setError(""); }} className="font-semibold text-[#2f5be8] hover:text-[#254bcc] disabled:opacity-50">
                    Change email
                  </button>
                  <button type="button" disabled={loading} onClick={resendOtp} className="font-semibold text-slate-500 hover:text-slate-700 disabled:opacity-50">
                    Resend code
                  </button>
                </div>
              ) : null}

              <Button className="w-full" disabled={loading || !email || (otpSent ? otp.length !== 6 : false)} onClick={otpSent ? verifyOtp : sendOtp}>
                {loading ? "Please wait..." : otpSent ? "Verify code" : "Send code"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            <p className="mt-6 text-center text-sm text-slate-500">
              {mode === "signup" ? "Already have an account?" : "New to SocketFi?"}{" "}
              <button type="button" onClick={() => { setError(""); setOtpSent(false); setOtp(""); setMode(mode === "signup" ? "login" : "signup"); }} className="font-semibold text-[#2f5be8] hover:text-[#254bcc]">
                {mode === "signup" ? "Sign in" : "Create account"}
              </button>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
