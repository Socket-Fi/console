import { useState } from "react";
import { ArrowRight, Check, Globe2, KeyRound, Layers3, LockKeyhole } from "lucide-react";
import { apiRequest } from "../lib/api";
import { normalizeAccount, storeSession } from "../lib/auth";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import BrandMark from "../components/portal/BrandMark";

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
    <div className="min-h-screen bg-socket-cloud text-slate-900 lg:grid lg:grid-cols-[1.05fr_.95fr]">
      <section className="premium-panel relative hidden min-h-screen overflow-hidden px-12 py-10 text-white lg:flex lg:flex-col xl:px-20">
        <div className="absolute -left-28 bottom-10 h-96 w-96 rounded-full border border-white/10 bg-indigo-400/[0.04]" />
        <BrandMark inverse />
        <div className="relative my-auto max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-socket-mint">Developer control plane</p>
          <h1 className="mt-5 text-5xl font-semibold tracking-[-0.055em] xl:text-6xl">
            Infrastructure your product can build on.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-8 text-white/55">
            Configure embedded smart accounts, project credentials, exact origins, and paymasters from one secure workspace.
          </p>
          <div className="mt-10 space-y-4">
            {[["Project-scoped credentials", KeyRound], ["Exact origin allowlists", Globe2], ["React and React Native SDKs", Layers3]].map(([label, Icon]) => <div key={label} className="flex items-center gap-3 text-sm font-semibold text-white/75"><span className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.06] text-socket-mint"><Icon className="h-4 w-4" /></span>{label}<Check className="ml-auto h-4 w-4 text-socket-mint" /></div>)}
          </div>
        </div>
        <p className="relative text-xs text-white/30">Smart-account infrastructure for production applications.</p>
      </section>

      <section className="flex min-h-screen items-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-[440px]">
          <div className="mb-9 lg:hidden"><BrandMark /></div>
          <div className="rounded-[28px] border border-slate-200/80 bg-white p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] sm:p-8">
            <div className="flex items-start justify-between gap-6">
              <div>
                <p className="console-label text-socket-800">Secure console access</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
                  {mode === "signup" ? "Create your account" : "Welcome back"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {mode === "signup" ? "Start building with SocketFi in minutes." : "Sign in to manage your projects and API keys."}
                </p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-socket-950 text-socket-mint">
                <LockKeyhole className="h-5 w-5" />
              </div>
            </div>

            <div className="mt-8 space-y-4">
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
                  <button type="button" disabled={loading} onClick={() => { setOtpSent(false); setOtp(""); setError(""); }} className="font-semibold text-socket-900 hover:text-socket-800 disabled:opacity-50">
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
              <button type="button" onClick={() => { setError(""); setOtpSent(false); setOtp(""); setMode(mode === "signup" ? "login" : "signup"); }} className="font-semibold text-socket-900 hover:text-socket-800">
                {mode === "signup" ? "Sign in" : "Create account"}
              </button>
            </p>
          </div>
          <p className="mt-6 text-center text-xs leading-5 text-slate-400">By continuing, you agree to SocketFi’s <a href="/terms-and-conditions" className="underline hover:text-slate-600">Terms</a> and <a href="/privacy-policy" className="underline hover:text-slate-600">Privacy Policy</a>.</p>
        </div>
      </section>
    </div>
  );
}
