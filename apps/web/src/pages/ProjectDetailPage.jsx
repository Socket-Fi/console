import { useEffect, useState } from "react";
import { useNavigate, useOutletContext, useParams, useSearchParams } from "react-router-dom";
import { X, ArrowLeft } from "lucide-react";
import { apiRequest } from "../lib/api";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import CopyButton from "../components/ui/CopyButton";
import Field from "../components/ui/Field";
import TextArea from "../components/ui/TextArea";
import RegenerateModal from "../components/portal/RegenerateModal";
import ModalShell from "../components/portal/ModalShell";
import ProjectTabs from "../components/portal/ProjectTabs";
import ProjectOverview from "../components/portal/ProjectOverview";
import TenantDomainsPage from "./TenantDomainsPage";
import ActionNotification from "../components/ui/ActionNotification";
import useActionFeedback from "../lib/useActionFeedback";

export default function ProjectDetailPage() {
  const navigate = useNavigate(), { projectId } = useParams();
  const { accessToken, projects, loading, error: loadError, reloadProjects, updateProject, archiveProject, regenerateSecret, regenerateKeys } = useOutletContext();
  const project = projects.find(p => p.id === projectId);
  const [draft, setDraft] = useState(project || {});
  const [params] = useSearchParams();
  const network = params.get("network") === "PUBLIC" ? "PUBLIC" : "TESTNET";
  const tab = params.get("view") === "activate" ? "domains" : ["credentials", "domains", "settings"].includes(params.get("view")) ? params.get("view") : "overview";
  function changeNetwork(value) {
    if (value === network) return;
    const next = new URLSearchParams(params); next.set("network", value);
    next.set("view", "domains");
    leave(`/projects/${encodeURIComponent(projectId)}?${next}`);
  }
  const [leaveTo, setLeaveTo] = useState("/");
  const [domainDirty, setDomainDirty] = useState(false), [domainBusy, setDomainBusy] = useState(false);
  function leave(destination) { if (changed) { setLeaveTo(destination); setConfirmClose(true); } else { dismiss(); navigate(destination); } }
  const [saving, setSaving] = useState(false), [confirmClose, setConfirmClose] = useState(false);
  const { notification, setError, setNotice, dismiss } = useActionFeedback();
  const [regenerate, setRegenerate] = useState(null), [archiving, setArchiving] = useState(false), [confirmArchive, setConfirmArchive] = useState(false), [archiveError, setArchiveError] = useState("");

  const [tenantSnapshot, setTenantSnapshot] = useState(null);
  const tenantData = tenantSnapshot?.projectId === projectId ? tenantSnapshot.data : null;
  const tenantError = tenantSnapshot?.projectId === projectId ? tenantSnapshot.error : null;
  const tenantCount = tenantError ? -1 : tenantData ? tenantData.tenants.length : null;
  useEffect(() => { if (project) setDraft(project); }, [project]);
  useEffect(() => {
    const controller = new AbortController(); setTenantSnapshot(null);
    apiRequest(`/projects/${encodeURIComponent(projectId)}/tenants`, { accessToken, signal: controller.signal }).then(data => { if (!controller.signal.aborted) setTenantSnapshot({ projectId, data }); }).catch(() => { if (!controller.signal.aborted) setTenantSnapshot({ projectId, error: true }); });
    return () => controller.abort();
  }, [accessToken, projectId, tab, network]);
  function change(key, value) { setDraft(d => ({ ...d, [key]: value })); setError(""); setNotice(""); }
  const changed = domainDirty || (tab === "settings" && project && ["name", "description"].some(key => (draft[key] || "") !== (project[key] || "")));
  useEffect(() => {
    if (!changed) return;
    const warn = event => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);
  async function save(event) {
    event.preventDefault(); if (saving) return; setSaving(true); setError(""); setNotice("");
    try { const data = await apiRequest(`/projects/${project.id}`, { method: "PATCH", accessToken, body: { name: draft.name.trim(), description: draft.description } }); updateProject(data.project); setNotice({ title: "Project updated", message: "Your project settings have been saved." }); }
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
    <div className="mb-5 flex items-center justify-between gap-3"><Button variant="ghost" className="-ml-3" disabled={saving || domainBusy} onClick={() => leave("/")}><ArrowLeft className="h-4 w-4" />Projects</Button><Button variant="ghost" aria-label="Close project" title="Close project" className="h-11 w-11 shrink-0 !p-0" disabled={saving || domainBusy} onClick={() => leave("/")}><X aria-hidden="true" className="h-5 w-5" /></Button></div>
    <PageHeader eyebrow="Project" title={project.name} />
    <ProjectTabs projectId={projectId} active={tab} network={network} disabled={saving || domainBusy} onNavigate={leave} />
    {tab === "overview" && <ProjectOverview key={projectId} project={project} tenants={tenantData} tenantError={tenantError} accessToken={accessToken} />}
    {tab === "domains" && <TenantDomainsPage key={`${projectId}:${network}`} embeddedProjectId={projectId} embeddedNetwork={network} onNetworkChange={changeNetwork} onDirtyChange={setDomainDirty} onBusyChange={setDomainBusy} />}

    {tab === "credentials" && <div className="mt-7 space-y-6"><section className="console-card p-6 sm:p-8"><h2 className="text-lg font-semibold">Client credentials</h2><p className="mt-2 text-sm leading-6 text-slate-500">This credential pair is shared across the project’s approved networks. The secret authenticates your server; network permissions are enforced separately.</p><div className="mt-6 grid gap-5 md:grid-cols-2"><div className="min-w-0 rounded-xl bg-slate-50 p-4"><p className="text-xs font-medium text-slate-500">Client ID</p><div className="mt-2 flex items-center gap-3"><code className="min-w-0 flex-1 break-all text-sm">{project.clientId}</code><CopyButton value={project.clientId} compact /></div></div><div className="min-w-0 rounded-xl bg-slate-50 p-4"><p className="text-xs font-medium text-slate-500">Client secret</p><p className="mt-3 font-mono text-sm">••••••••••••{project.secretLast4}</p><p className="mt-2 text-xs text-slate-500">Only shown when created or replaced.</p></div></div><div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5"><p className="max-w-lg text-xs leading-5 text-slate-500">Replacing the secret immediately revokes the previous one. Update your server configuration after replacement.</p><Button variant="secondary" onClick={() => setRegenerate("secret")}>Replace client secret</Button></div></section>

    </div>}
    {tab === "settings" && <div className="mt-7 space-y-6"><form onSubmit={save} className="console-card p-6 sm:p-8"><h2 className="text-lg font-semibold">General</h2><div className="mt-6 space-y-6"><Field label="Project name" required maxLength={120} disabled={saving} value={draft.name || ""} onChange={e => change("name",e.target.value)} /><div><p className="text-sm font-semibold">Project identifier</p><p className="mt-2 break-all font-mono text-sm text-slate-600">{project.identifier}</p><p className="mt-2 text-xs text-slate-500">Assigned at creation and kept unchanged when you rename the project.</p></div><TextArea label="Description" hint="Optional" maxLength={1000} disabled={saving} value={draft.description || ""} onChange={e => change("description",e.target.value)} /></div><div className="mt-7 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">{changed && <p role="status" className="mr-auto text-xs font-medium text-slate-600">Unsaved changes</p>}<Button variant="secondary" disabled={!changed || saving} onClick={() => { setDraft(project); setError(""); setNotice(""); }}>Discard changes</Button><Button type="submit" loading={saving} disabled={!changed || !draft.name?.trim()}>{saving ? "Saving…" : "Save changes"}</Button></div></form>
      <section className="console-card p-6 sm:p-8"><h2 className="text-lg font-semibold">Advanced actions</h2><div className="mt-5 divide-y divide-slate-100"><div className="flex flex-wrap items-center justify-between gap-4 pb-5"><div className="max-w-xl"><h3 className="text-sm font-semibold">Replace all client credentials</h3><p className="mt-1 text-xs leading-5 text-slate-500">{tenantCount === null ? "Checking domain configuration…" : tenantCount < 0 ? "Domain status could not be checked. Reload before replacing all credentials." : tenantCount > 0 ? "This project has a domain setup. Replace only the client secret to preserve its identity." : "Creates a different client ID and revokes the current credentials. Existing integrations will need updating."}</p></div><Button variant="secondary" disabled={tenantCount !== 0} onClick={() => setRegenerate("keys")}>Replace credentials</Button></div><div className="flex flex-wrap items-center justify-between gap-4 pt-5"><div className="max-w-xl"><h3 className="text-sm font-semibold">Archive project</h3><p className="mt-1 text-xs leading-5 text-slate-500">Removes this project from your workspace and disables project access. Existing smart accounts are not deleted.</p></div><Button variant="danger" onClick={() => { setArchiveError(""); setConfirmArchive(true); }}>Archive project</Button></div></div></section>
    </div>}
    {confirmClose && <ModalShell title="Discard unsaved changes?" description="Your saved project settings will stay unchanged." onClose={() => setConfirmClose(false)}><div className="flex flex-wrap justify-end gap-3"><Button variant="secondary" onClick={() => setConfirmClose(false)}>Keep editing</Button><Button onClick={() => { setDraft(project); setDomainDirty(false); dismiss(); navigate(leaveTo); setConfirmClose(false); }}>Discard changes</Button></div></ModalShell>}
    {regenerate && <RegenerateModal type={regenerate} project={project} accessToken={accessToken} onClose={() => setRegenerate(null)} onRegenerateSecret={regenerateSecret} onRegenerateKeys={regenerateKeys} />}
    {confirmArchive && <ModalShell title="Archive this project?" description={project.name} blockClose={archiving} onClose={() => setConfirmArchive(false)}><p className="text-sm leading-6 text-slate-600">Project access will be disabled. Make sure your application no longer depends on these credentials before continuing.</p>{archiveError && <div className="mt-4"><Alert>{archiveError}</Alert></div>}<div className="mt-7 flex justify-end gap-3"><Button variant="secondary" disabled={archiving} onClick={() => setConfirmArchive(false)}>Cancel</Button><Button variant="danger" loading={archiving} onClick={archive}>{archiving ? "Archiving…" : "Archive project"}</Button></div></ModalShell>}
  </div>;
}
