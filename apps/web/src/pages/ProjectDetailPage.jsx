import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { X, ArrowLeft, ArrowRight, KeyRound, Globe2, PanelsTopLeft, ExternalLink } from "lucide-react";
import { apiRequest } from "../lib/api";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import CopyButton from "../components/ui/CopyButton";
import Field from "../components/ui/Field";
import TextArea from "../components/ui/TextArea";
import RegenerateModal from "../components/portal/RegenerateModal";
import ModalShell from "../components/portal/ModalShell";
import ManagedAccountSetup from "../components/portal/ManagedAccountSetup";
import ActionNotification from "../components/ui/ActionNotification";
import useActionFeedback from "../lib/useActionFeedback";

export default function ProjectDetailPage() {
  const navigate = useNavigate(), { projectId } = useParams();
  const { accessToken, projects, loading, error: loadError, reloadProjects, updateProject, archiveProject, regenerateSecret, regenerateKeys } = useOutletContext();
  const project = projects.find(p => p.id === projectId);
  const [draft, setDraft] = useState(project || {}), [tab, setTab] = useState("overview");
  const [saving, setSaving] = useState(false), [confirmClose, setConfirmClose] = useState(false);
  const { notification, setError, setNotice, dismiss } = useActionFeedback();
  const [regenerate, setRegenerate] = useState(null), [archiving, setArchiving] = useState(false), [confirmArchive, setConfirmArchive] = useState(false), [archiveError, setArchiveError] = useState("");
  const [tenantCount, setTenantCount] = useState(null);
  useEffect(() => { if (project) setDraft(project); }, [project]);
  useEffect(() => {
    const controller = new AbortController(); setTenantCount(null);
    apiRequest(`/projects/${encodeURIComponent(projectId)}/tenants`, { accessToken, signal: controller.signal }).then(data => { if (!controller.signal.aborted) setTenantCount(data.tenants.length); }).catch(() => { if (!controller.signal.aborted) setTenantCount(-1); });
    return () => controller.abort();
  }, [accessToken, projectId]);
  function change(key, value) { setDraft(d => ({ ...d, [key]: value })); setError(""); setNotice(""); }
  const changed = project && ["name", "domains", "description"].some(key => (draft[key] || "") !== (project[key] || ""));
  useEffect(() => {
    if (!changed) return;
    const warn = event => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);
  async function save(event) {
    event.preventDefault(); if (saving) return; setSaving(true); setError(""); setNotice("");
    try { const data = await apiRequest(`/projects/${project.id}`, { method: "PATCH", accessToken, body: { name: draft.name.trim(), domains: draft.domains, description: draft.description } }); updateProject(data.project); setNotice({ title: "Project updated", message: "Your project settings have been saved." }); }
    catch (err) { setError(err.message); } finally { setSaving(false); }
  }
  async function archive() {
    if (archiving) return; setArchiving(true); setArchiveError("");
    try { await archiveProject(project.id); } catch (err) { setArchiveError(err.message); setArchiving(false); }
  }
  if (loading) return <div role="status" className="console-card p-8 text-sm text-slate-500">Loading project…</div>;
  if (loadError) return <div className="space-y-4"><Alert>{loadError}</Alert><Button onClick={reloadProjects}>Try again</Button></div>;
  if (!project) return <div className="console-card p-8"><h1 className="text-xl font-semibold">Project unavailable</h1><p className="mt-2 text-sm text-slate-500">It may have been archived or is no longer accessible.</p><Button className="mt-5" onClick={() => navigate("/")}>Back to projects</Button></div>;
  return <div className="mx-auto max-w-5xl">
    <ActionNotification notification={notification} onDismiss={dismiss} />
    <div className="mb-5 flex items-center justify-between gap-3"><Link to="/" onClick={event => { if (changed) { event.preventDefault(); setConfirmClose(true); } }} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-slate-500"><ArrowLeft className="h-4 w-4" />Projects</Link><Button variant="ghost" aria-label="Close project" title="Close project" className="h-11 w-11 shrink-0 !p-0" disabled={saving} onClick={() => changed ? setConfirmClose(true) : navigate("/")}><X aria-hidden="true" className="h-5 w-5" /></Button></div>
    <PageHeader title={project.name} description={project.description || undefined} action={<span className={`mt-2 rounded-full px-3 py-1 text-xs font-medium ${project.status === "live" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{project.status === "live" ? "Active project" : "Disabled project"}</span>} />
    <div className="mt-3 flex min-w-0 items-center gap-2 text-slate-500"><span className="sr-only">Project identifier</span><code className="min-w-0 break-all text-sm">{project.identifier}</code><CopyButton value={project.identifier} compact /></div>
    <div className="mt-6 flex gap-1 border-b border-slate-200" aria-label="Project sections" role="group">{[["overview","Overview"],["credentials","Credentials"],["settings","Settings"]].map(([key,label]) => <button key={key} type="button" disabled={saving} aria-pressed={tab === key} onClick={() => { setTab(key); setError(""); setNotice(""); }} className={`min-h-12 border-b-2 px-4 text-sm font-semibold ${tab === key ? "border-socket-900 text-socket-900" : "border-transparent text-slate-500 hover:text-slate-900"}`}>{label}</button>)}</div>
    {tab === "overview" && <><div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]"><section aria-labelledby="configuration-heading" className="console-card mt-7 overflow-hidden">
      <div className="border-b border-slate-100 px-5 py-5 sm:px-7"><h2 id="configuration-heading" className="text-base font-semibold text-slate-950">Project configuration</h2></div>
      <div className="divide-y divide-slate-100">
        <ConfigurationRow icon={KeyRound} title="Credentials" description="Client ID and server secret" action="View credentials" onClick={() => setTab("credentials")} />
        <ConfigurationRow icon={PanelsTopLeft} title="Website origins" description={originSummary(project.domains)} action="Manage website origins" onClick={() => setTab("settings")} />
        <ConfigurationRow icon={Globe2} title="Passkey domains" description={tenantCount === null ? "Loading domain configuration…" : tenantCount < 0 ? "Domain status unavailable. Open to try again." : tenantCount === 0 ? "Use your own domain for passkey sign-in" : `${tenantCount} domain configuration${tenantCount === 1 ? "" : "s"} · View verification and network status`} badge={tenantCount === 0 ? "Optional" : undefined} action="Configure passkey domain" onClick={() => navigate(`/domains?project=${encodeURIComponent(projectId)}`)} />
      </div>
      <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:px-7"><p className="text-xs leading-5 text-slate-500">Custom passkey domains are optional. You can also integrate SocketFi-hosted sign-in.</p></div>
    </section><aside className="console-card mt-0 p-5 sm:p-6 lg:mt-7"><h2 className="text-sm font-semibold">Account deployment</h2><p className="mt-3 text-sm font-medium text-slate-800">{project.paymaster ? "Managed authority assigned" : "Managed authority not configured"}</p><p className="mt-2 text-sm leading-6 text-slate-500">{project.paymaster ? "Your project has a managed account. Network activation and fee sponsorship are configured separately." : "SocketFi automatically prepares a managed account for this project. Your users retain control through their own signers."}</p><ManagedAccountSetup key={projectId} project={project} accessToken={accessToken} onReady={updateProject} /><Link to={`/domains?project=${encodeURIComponent(projectId)}`} className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-socket-900">Manage domain setup<ArrowRight className="h-4 w-4" /></Link><div className="mt-4 border-t border-slate-100 pt-4"><p className="text-xs leading-5 text-slate-500">Using hosted sign-in? Custom domain setup is optional.</p></div></aside></div><div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-slate-500"><span>Created {new Date(project.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</span><a href="https://docs.socket.fi" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 font-semibold text-slate-600 hover:text-socket-900">Integration guide<ExternalLink aria-hidden="true" className="h-3.5 w-3.5" /></a></div></>}
    {tab === "credentials" && <div className="mt-7 space-y-6"><section className="console-card p-6 sm:p-8"><h2 className="text-lg font-semibold">Client credentials</h2><p className="mt-2 text-sm leading-6 text-slate-500">The client ID identifies your project. The secret authenticates your server.</p><div className="mt-6 grid gap-5 md:grid-cols-2"><div className="min-w-0 rounded-xl bg-slate-50 p-4"><p className="text-xs font-medium text-slate-500">Client ID</p><div className="mt-2 flex items-center gap-3"><code className="min-w-0 flex-1 break-all text-sm">{project.clientId}</code><CopyButton value={project.clientId} compact /></div></div><div className="min-w-0 rounded-xl bg-slate-50 p-4"><p className="text-xs font-medium text-slate-500">Client secret</p><p className="mt-3 font-mono text-sm">••••••••••••{project.secretLast4}</p><p className="mt-2 text-xs text-slate-500">Only shown when created or replaced.</p></div></div><div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5"><p className="max-w-lg text-xs leading-5 text-slate-500">Replacing the secret immediately revokes the previous one. Update your server configuration after replacement.</p><Button variant="secondary" onClick={() => setRegenerate("secret")}>Replace client secret</Button></div></section>
      {project.paymaster && <section className="console-card p-6"><h2 className="font-semibold">Fee sponsorship account</h2><div className="mt-4 flex min-w-0 items-center gap-3"><code className="min-w-0 flex-1 break-all text-xs">{project.paymaster}</code><CopyButton value={project.paymaster} compact /></div><p className="mt-3 text-sm leading-6 text-slate-500">Fee sponsorship requires an enabled policy and a funded sponsorship account on the selected network.</p></section>}
    </div>}
    {tab === "settings" && <div className="mt-7 space-y-6"><form onSubmit={save} className="console-card p-6 sm:p-8"><h2 className="text-lg font-semibold">Project settings</h2><div className="mt-6 space-y-6"><Field label="Project name" required maxLength={120} disabled={saving} value={draft.name || ""} onChange={e => change("name",e.target.value)} /><div><p className="text-sm font-semibold">Project identifier</p><p className="mt-2 break-all font-mono text-sm text-slate-600">{project.identifier}</p><p className="mt-2 text-xs text-slate-500">Assigned at creation and kept unchanged when you rename the project.</p></div><TextArea label="Website origins" hint="Optional" placeholder="https://app.example.com" disabled={saving} value={String(draft.domains || "").replaceAll(", ", "\n")} onChange={e => change("domains", e.target.value.split("\n").join(", "))} /><p className="!mt-2 text-xs leading-5 text-slate-500">One origin per line, including its scheme. Use localhost for development. Custom passkey domains are verified separately.</p><TextArea label="Description" hint="Optional" maxLength={1000} disabled={saving} value={draft.description || ""} onChange={e => change("description",e.target.value)} /></div><div className="mt-7 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">{changed && <p role="status" className="mr-auto text-xs font-medium text-slate-600">Unsaved changes</p>}<Button variant="secondary" disabled={!changed || saving} onClick={() => { setDraft(project); setError(""); setNotice(""); }}>Discard changes</Button><Button type="submit" loading={saving} disabled={!changed || !draft.name?.trim()}>{saving ? "Saving…" : "Save changes"}</Button></div></form>
      <section className="console-card p-6 sm:p-8"><h2 className="text-lg font-semibold">Advanced actions</h2><div className="mt-5 divide-y divide-slate-100"><div className="flex flex-wrap items-center justify-between gap-4 pb-5"><div className="max-w-xl"><h3 className="text-sm font-semibold">Replace all client credentials</h3><p className="mt-1 text-xs leading-5 text-slate-500">{tenantCount === null ? "Checking domain configuration…" : tenantCount < 0 ? "Domain status could not be checked. Reload before replacing all credentials." : tenantCount > 0 ? "This project has a domain setup. Replace only the client secret to preserve its identity." : "Creates a different client ID and revokes the current credentials. Existing integrations will need updating."}</p></div><Button variant="secondary" disabled={tenantCount !== 0} onClick={() => setRegenerate("keys")}>Replace credentials</Button></div><div className="flex flex-wrap items-center justify-between gap-4 pt-5"><div className="max-w-xl"><h3 className="text-sm font-semibold">Archive project</h3><p className="mt-1 text-xs leading-5 text-slate-500">Removes this project from your workspace and disables project access. Existing smart accounts are not deleted.</p></div><Button variant="danger" onClick={() => { setArchiveError(""); setConfirmArchive(true); }}>Archive project</Button></div></div></section>
    </div>}
    {confirmClose && <ModalShell title="Discard unsaved changes?" description="Your saved project settings will stay unchanged." onClose={() => setConfirmClose(false)}><div className="flex flex-wrap justify-end gap-3"><Button variant="secondary" onClick={() => setConfirmClose(false)}>Keep editing</Button><Button onClick={() => navigate("/")}>Discard and close</Button></div></ModalShell>}
    {regenerate && <RegenerateModal type={regenerate} project={project} accessToken={accessToken} onClose={() => setRegenerate(null)} onRegenerateSecret={regenerateSecret} onRegenerateKeys={regenerateKeys} />}
    {confirmArchive && <ModalShell title="Archive this project?" description={project.name} blockClose={archiving} onClose={() => setConfirmArchive(false)}><p className="text-sm leading-6 text-slate-600">Project access will be disabled. Make sure your application no longer depends on these credentials before continuing.</p>{archiveError && <div className="mt-4"><Alert>{archiveError}</Alert></div>}<div className="mt-7 flex justify-end gap-3"><Button variant="secondary" disabled={archiving} onClick={() => setConfirmArchive(false)}>Cancel</Button><Button variant="danger" loading={archiving} onClick={archive}>{archiving ? "Archiving…" : "Archive project"}</Button></div></ModalShell>}
  </div>;
}
function originSummary(domains) {
  const origins = [...new Set(String(domains || "").split(/[,\n]/).map(origin => origin.trim()).filter(Boolean))];
  return origins.length === 0 ? "No website origins added" : origins.length === 1 ? origins[0] : `${origins.length} website origins added`;
}

function ConfigurationRow({ icon: Icon, title, description, badge, action, onClick }) {
  return <button type="button" aria-label={action} onClick={onClick} className="group flex w-full items-center gap-4 px-5 py-6 text-left transition-colors hover:bg-slate-50 focus-visible:-outline-offset-4 sm:gap-5 sm:px-7">
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-slate-200/70 bg-slate-50 text-slate-600 group-hover:border-indigo-100 group-hover:bg-indigo-50 group-hover:text-socket-900"><Icon aria-hidden="true" className="h-5 w-5" /></span>
    <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="text-sm font-semibold text-slate-950">{title}</span>{badge && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">{badge}</span>}</span><span className="mt-1 block break-words text-sm leading-6 text-slate-500">{description}</span></span>
    <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-socket-900" />
  </button>;
}
