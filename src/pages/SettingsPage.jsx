import { useOutletContext } from "react-router-dom";
import { Building2, KeyRound, LockKeyhole, Mail, ShieldCheck, UserRound } from "lucide-react";

export default function SettingsPage() {
  const { user } = useOutletContext();
  return <div>
    <header><p className="console-label">Account</p><h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-4xl">Workspace</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">Your developer identity and current console security posture.</p></header>
    <div className="mt-8 grid gap-6 xl:grid-cols-[1.15fr_.85fr]">
      <section className="console-card p-6 sm:p-7"><div className="flex items-center gap-4"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-socket-900 text-lg font-bold text-white">{(user?.name || "D").slice(0, 1).toUpperCase()}</span><div><h2 className="font-semibold text-slate-950">Developer profile</h2><p className="mt-1 text-xs text-slate-500">Profile changes are managed through support.</p></div></div><dl className="mt-7 divide-y divide-slate-100"><Row icon={UserRound} label="Name" value={user?.name} /><Row icon={Mail} label="Email" value={user?.email} /><Row icon={Building2} label="Company" value={user?.company} /></dl></section>
      <section className="console-card p-6 sm:p-7"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-socket-900"><ShieldCheck className="h-5 w-5" /></span><div><h2 className="font-semibold text-slate-950">Security</h2><p className="mt-1 text-xs text-slate-500">Current sign-in controls</p></div></div><div className="mt-6 space-y-3"><SecurityRow icon={Mail} title="Email verification" copy="One-time code required at sign in" /><SecurityRow icon={LockKeyhole} title="Authenticated session" copy="Console API access is bearer authenticated" /><SecurityRow icon={KeyRound} title="One-time secrets" copy="Client secrets are only displayed on issuance" /></div></section>
    </div>
    <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm font-semibold text-slate-900">Need to change workspace details?</p><p className="mt-1 text-xs leading-5 text-slate-500">Contact <a className="font-semibold text-socket-900 hover:underline" href="mailto:support@socket.fi">support@socket.fi</a>. Team membership and organization roles are not enabled in this console yet.</p></div>
  </div>;
}
function Row({ icon: Icon, label, value }) { return <div className="grid gap-2 py-4 sm:grid-cols-[150px_1fr]"><dt className="flex items-center gap-2 text-xs font-semibold text-slate-400"><Icon className="h-4 w-4" />{label}</dt><dd className="text-sm font-medium text-slate-800">{value || "Not provided"}</dd></div> }
function SecurityRow({ icon: Icon, title, copy }) { return <div className="flex gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4"><Icon className="mt-0.5 h-4 w-4 shrink-0 text-socket-800" /><div><p className="text-sm font-semibold text-slate-800">{title}</p><p className="mt-1 text-xs leading-5 text-slate-500">{copy}</p></div></div> }
