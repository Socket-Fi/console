import { useEffect, useState } from "react";
import { apiRequest } from "../../lib/api";
import { splitOrigins } from "../../lib/origins.mjs";
import Button from "../ui/Button";
import TextArea from "../ui/TextArea";
import ActionNotification from "../ui/ActionNotification";
import useActionFeedback from "../../lib/useActionFeedback";

export default function ApplicationOrigins({ project, accessToken, onSaved, disabled, onDirtyChange, onBusyChange }) {
  const saved = splitOrigins(project.domains).join("\n");
  const [draft, setDraft] = useState(saved);
  const [editing, setEditing] = useState(false), [busy, setBusy] = useState(false);
  const { notification, setError, setNotice, dismiss } = useActionFeedback();
  const changed = splitOrigins(draft).join("\n") !== saved;
  useEffect(() => { onDirtyChange?.(editing && changed); }, [editing, changed, onDirtyChange]);
  useEffect(() => { onBusyChange?.(busy); }, [busy, onBusyChange]);
  useEffect(() => () => { onDirtyChange?.(false); onBusyChange?.(false); }, [onDirtyChange, onBusyChange]);
  async function save(event) {
    event.preventDefault(); if (busy) return;
    setBusy(true); dismiss();
    try {
      const data = await apiRequest(`/projects/${encodeURIComponent(project.id)}`, { method: "PATCH", accessToken, body: { domains: splitOrigins(draft) } });
      onSaved(data.project); setDraft(splitOrigins(data.project.domains).join("\n")); setEditing(false);
      setNotice({ title: "App origins saved", message: "Your project URLs are updated. Existing passkey policies stay unchanged." });
    } catch (error) { setError(error.message); } finally { setBusy(false); }
  }
  return <section className="console-card mt-6 p-5 sm:px-7">
    <ActionNotification notification={notification} onDismiss={dismiss} />
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><h2 className="text-sm font-semibold">App origins</h2><p className="mt-1 text-xs leading-5 text-slate-500">{splitOrigins(saved).length ? `${splitOrigins(saved).length} saved website URL${splitOrigins(saved).length === 1 ? "" : "s"}` : "No website URLs saved"} · Shared project settings</p></div><Button variant="ghost" disabled={disabled || busy} aria-expanded={editing} onClick={() => { if (editing) setDraft(saved); setEditing(!editing); dismiss(); }}>{editing ? "Cancel" : "Manage app origins"}</Button></div>
    {editing && <form className="mt-5 border-t border-slate-100 pt-5" onSubmit={save}><TextArea label="Website origins" rows={3} value={draft} disabled={busy || disabled} placeholder="https://app.example.com" onChange={event => { setDraft(event.target.value); dismiss(); }} /><p className="mt-2 text-xs leading-5 text-slate-500">One full origin per line. Custom passkey origins are reviewed and activated in the network setup below.</p><div className="mt-4 flex justify-end"><Button type="submit" loading={busy} disabled={!changed || disabled}>{busy ? "Saving…" : "Save app origins"}</Button></div></form>}
  </section>;
}
