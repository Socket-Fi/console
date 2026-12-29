import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { ShieldCheck, Mail } from "lucide-react";
import { apiRequest } from "../lib/api";
import { normalizeAccount } from "../lib/auth";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import ActionNotification from "../components/ui/ActionNotification";
import useActionFeedback from "../lib/useActionFeedback";

export default function SettingsPage() {
  const { user, accessToken, updateUser } = useOutletContext();
  const [name, setName] = useState(user.name || ""), [company, setCompany] = useState(user.company || "");
  const [busy, setBusy] = useState(false);
  const { notification, setError, setNotice, dismiss } = useActionFeedback();
  const changed = name !== user.name || company !== user.company;
  async function save(event) {
    event.preventDefault(); if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try { const data = await apiRequest("/auth/register", { method: "POST", accessToken, body: { fullName: name.trim(), companyName: company.trim() } }); const next = normalizeAccount(data.account); updateUser(next); setName(next.name); setCompany(next.company); setNotice({ title: "Profile updated", message: "Your workspace details have been saved." }); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return <div className="mx-auto max-w-5xl"><ActionNotification notification={notification} onDismiss={dismiss} /><PageHeader eyebrow="Account" title="Workspace" description="Keep your developer profile and workspace details up to date." />
    <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"><form onSubmit={save} className="console-card p-6 sm:p-8"><h2 className="text-lg font-semibold">Profile details</h2><p className="mt-2 text-sm text-slate-500">These details identify you in the console.</p><div className="mt-6 space-y-5"><Field label="Full name" autoComplete="name" required maxLength={120} disabled={busy} value={name} onChange={e => { setName(e.target.value); setError(""); setNotice(""); }} /><Field label="Company or team name" autoComplete="organization" required maxLength={120} disabled={busy} value={company} onChange={e => { setCompany(e.target.value); setError(""); setNotice(""); }} /><div><p className="text-sm font-semibold text-slate-800">Sign-in email</p><p className="mt-2 break-all text-sm text-slate-600">{user.email}</p><p className="mt-2 text-xs leading-5 text-slate-500">Contact support to change your sign-in email.</p></div></div><div className="mt-7 flex justify-end border-t border-slate-100 pt-5"><Button type="submit" loading={busy} disabled={!changed || !name.trim() || !company.trim()}>{busy ? "Saving…" : "Save changes"}</Button></div></form>
      <div className="space-y-5"><section className="console-card p-6"><ShieldCheck className="h-6 w-6 text-socket-900" /><h2 className="mt-4 font-semibold">Account security</h2><p className="mt-2 text-sm leading-6 text-slate-500">A one-time email code protects sign-in. Project secrets are shown only when created or replaced.</p><p className="mt-3 text-sm leading-6 text-slate-500">Manage client credentials from the Credentials tab in each project.</p></section><a href="mailto:info@socket.fi" className="console-card flex items-center gap-3 p-5 text-sm font-semibold text-socket-900"><Mail className="h-4 w-4" />Contact support</a></div>
    </div></div>;
}
