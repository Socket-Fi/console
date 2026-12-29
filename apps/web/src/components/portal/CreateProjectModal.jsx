import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { apiRequest } from "../../lib/api";
import { identifierPreview } from "../../lib/project";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import Field from "../ui/Field";
import ModalShell from "./ModalShell";
import SecretBox from "./SecretBox";

export default function CreateProjectModal({ onClose, onCreate, accessToken, onCheckProjects }) {
  const [name, setName] = useState("");
  const [created, setCreated] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [uncertain, setUncertain] = useState(false);
  async function create(event) {
    event.preventDefault(); if (loading || uncertain) return;
    setError(""); setLoading(true);
    try {
      const result = await apiRequest("/projects", { method: "POST", accessToken, body: { name: name.trim() } });
      if (!result?.project?.id || !result.project.identifier || !result.project.clientId || !result.clientSecret) {
        throw new Error("We could not confirm the complete response. Check your projects before trying again.");
      }
      setCreated(result);
    }
    catch (err) { setError(err.message); setUncertain(!err.status || err.status >= 500); }
    finally { setLoading(false); }
  }
  if (created) return <ModalShell key="credentials" title="Your project is ready" description="Save your credentials before you continue." onClose={() => onCreate(created.project)} blockClose={!confirmed}>
    <p className="mb-5 text-sm text-slate-600"><strong className="text-slate-950">{created.project.name}</strong><span className="mt-1 block break-all font-mono text-xs text-slate-500">{created.project.identifier}</span></p>
    <div className="space-y-4"><SecretBox label="Client ID" value={created.project.clientId} /><SecretBox label="Client secret" value={created.clientSecret} danger />
      <Alert type="warning">Store the secret on your server. It is shown only once and must never be included in your app.</Alert>
      <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 text-sm leading-6 text-slate-700"><input type="checkbox" className="mt-1 h-4 w-4" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />I have saved my client secret securely.</label>
      <Button className="w-full" disabled={!confirmed} onClick={() => onCreate(created.project)}>Open project <ArrowRight className="h-4 w-4" /></Button>
    </div>
  </ModalShell>;
  return <ModalShell title="Create a project" description="One project for your web and mobile applications." onClose={onClose} blockClose={loading}>
    <form onSubmit={create} className="space-y-6">
      {error && <Alert>{error}</Alert>}
      <div><Field label="Project name" placeholder="My application" required maxLength={120} autoComplete="off" disabled={loading || uncertain} value={name} onChange={e => { setName(e.target.value); setError(""); }} />
        <div className="mt-3 rounded-xl bg-slate-50 px-4 py-3"><p className="text-xs font-medium text-slate-500">Project identifier</p><p className="mt-1 break-all font-mono text-sm text-slate-800" aria-live="polite">{name.trim() ? identifierPreview(name) : "Generated from your project name"}</p><p className="mt-2 text-xs leading-5 text-slate-500">Assigned automatically. A number is added if the identifier is already used in your workspace.</p></div>
      </div>

      <p className="text-xs leading-5 text-slate-500">Configure website origins and a custom passkey domain after creating the project.</p>
      <div className="flex justify-end gap-3 border-t border-slate-100 pt-5"><Button variant="secondary" disabled={loading} onClick={onClose}>Cancel</Button>{uncertain ? <Button onClick={onCheckProjects}>Check projects</Button> : <Button type="submit" loading={loading} disabled={!name.trim()}>{loading ? "Creating project…" : "Create project"}</Button>}</div>
    </form>
  </ModalShell>;
}
