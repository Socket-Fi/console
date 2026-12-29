import { useEffect, useState } from "react";
import { ArrowRight, Layers3, KeyRound, Globe2 } from "lucide-react";
import { apiRequest } from "../lib/api";
import { normalizeAccount, storeSession } from "../lib/auth";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import BrandMark from "../components/portal/BrandMark";

export default function AuthScreen({ onLogin, onNeedsOnboarding }) {
  const [email, setEmail] = useState(""), [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0), [resent, setResent] = useState(false);
  useEffect(() => { if (!cooldown) return; const timer = setTimeout(() => setCooldown(n => n - 1), 1000); return () => clearTimeout(timer); }, [cooldown]);
  async function send(resend = false) {
    if (busy) return; setBusy(true); setError(""); setResent(false);
    try { await apiRequest(resend ? "/auth/otp/resend" : "/auth/send-otp", { method: "POST", body: { email: email.trim().toLowerCase() } }); setSent(true); setOtp(""); setCooldown(30); setResent(resend); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  async function submit(event) {
    event.preventDefault(); if (!sent) return send(); if (busy) return;
    setBusy(true); setError("");
    try { const data = await apiRequest("/auth/verify-otp", { method: "POST", body: { email: email.trim().toLowerCase(), otp } }); storeSession(data); const user = normalizeAccount(data.account); if (user.onboardingComplete) onLogin({ user, accessToken: data.accessToken, refreshToken: data.refreshToken }); else onNeedsOnboarding(data); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return <div className="min-h-[calc(100dvh-36px)] bg-socket-cloud lg:grid lg:grid-cols-2">
    <section className="premium-panel hidden flex-col p-12 text-white lg:flex xl:p-16"><BrandMark inverse /><div className="my-auto py-16"><p className="text-xs font-semibold uppercase tracking-[.18em] text-indigo-200">SocketFi for developers</p><h2 className="mt-5 max-w-lg text-5xl font-semibold leading-tight tracking-[-.05em]">Build the experience.<br />Keep users in control.</h2><p className="mt-6 max-w-md text-base leading-7 text-indigo-100/70">Bring smart accounts to your application with one place to manage projects, credentials and sign-in domains.</p><div className="mt-10 space-y-4">{[[KeyRound,"Project credentials"],[Globe2,"Your domain and branding"],[Layers3,"Web and mobile integrations"]].map(([Icon,label]) => <div key={label} className="flex items-center gap-3 text-sm text-indigo-100"><Icon className="h-4 w-4" />{label}</div>)}</div></div></section>
    <section className="flex items-center px-5 py-12 sm:px-10"><div className="mx-auto w-full max-w-md"><div className="mb-9 lg:hidden"><BrandMark /></div><div className="console-card p-6 sm:p-8"><p className="console-label">Developer console</p><h1 className="mt-3 text-2xl font-semibold tracking-tight">{sent ? "Check your inbox" : "Welcome to SocketFi"}</h1><p className="mt-3 text-sm leading-6 text-slate-500">{sent ? "Enter the six-digit code sent to your email." : "Enter your email to sign in or create your developer account."}</p>
      <form onSubmit={submit} className="mt-7 space-y-5">{error && <Alert>{error}</Alert>}{resent && <Alert type="success">A new code has been sent.</Alert>}{sent ? <div><p className="text-sm font-semibold text-slate-800">Email address</p><p className="mt-2 break-all text-sm leading-6 text-slate-600">{email.trim().toLowerCase()}</p></div> : <Field label="Email address" type="email" autoCapitalize="none" spellCheck={false} autoComplete="email" required disabled={busy} placeholder="you@company.com" value={email} onChange={e => { setEmail(e.target.value); setError(""); }} />}{sent && <Field label="Verification code" autoFocus autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required disabled={busy} value={otp} placeholder="000000" onChange={e => { setOtp(e.target.value.replace(/\D/g, "").slice(0,6)); setError(""); setResent(false); }} />}<Button type="submit" className="w-full" loading={busy} disabled={!email.trim() || (sent && otp.length !== 6)}>{busy ? "Please wait…" : sent ? "Verify code" : "Send code"}{!busy && <ArrowRight className="h-4 w-4" />}</Button>{sent && <div className="flex flex-wrap items-center justify-between gap-2"><Button variant="ghost" disabled={busy} onClick={() => { setSent(false); setOtp(""); setError(""); setResent(false); }}>Change email</Button><Button variant="ghost" disabled={busy || cooldown > 0} onClick={() => send(true)}>{cooldown ? `Resend in ${cooldown}s` : "Resend code"}</Button></div>}</form>
    </div><p className="mt-6 text-center text-xs leading-5 text-slate-500">By continuing, you agree to our <a href="/terms-and-conditions" className="underline">Terms</a> and <a href="/privacy-policy" className="underline">Privacy Policy</a>.</p></div></section>
  </div>;
}
