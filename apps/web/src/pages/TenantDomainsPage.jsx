import { useCallback, useEffect, useState, useRef } from "react";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import { X, Check, Globe2, Loader2, RefreshCw, ExternalLink, ArrowLeft } from "lucide-react";
import { apiRequest } from "../lib/api";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import TextArea from "../components/ui/TextArea";
import Select from "../components/ui/Select";
import PageHeader from "../components/ui/PageHeader";
import ActionNotification from "../components/ui/ActionNotification";
import useActionFeedback from "../lib/useActionFeedback";
import CopyButton from "../components/ui/CopyButton";
import TenantIntegrationDetails from "../components/portal/TenantIntegrationDetails";
import ManagedAccountSetup from "../components/portal/ManagedAccountSetup";
import ProjectActivation from "../components/portal/ProjectActivation";
import DomainPolicyUpdate from "../components/portal/DomainPolicyUpdate";
import ProductionDomainVerification from "../components/portal/ProductionDomainVerification";
import ProductionAccess from "../components/portal/ProductionAccess";
import ApplicationOrigins from "../components/portal/ApplicationOrigins";
import { compatibleOrigins } from "../lib/origins.mjs";
import ModalShell from "../components/portal/ModalShell";

const labels = { draft: "Mainnet draft · Not deployed", pending_domain: "Verify your domain", verified: "Ready to activate", pending_review: "Mainnet provisioning pending", approved: "Access provisioned · activation pending", preparing: "Preparing activation", submitted: "Activation submitted", active: "Active", suspended: "New deployments paused", failed: "Activation needs attention" };
const emptyForm = { rpId: "", origins: "", authority: "", deployment: "managed", localDevelopment: false, port: "5173" };

export default function TenantDomainsPage({ embeddedProjectId, embeddedNetwork, onNetworkChange, onDirtyChange, onBusyChange }) {
  const { projects, accessToken, openCreateProject, updateProject } = useOutletContext();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const projectId = embeddedProjectId || (projects.some(p => p.id === params.get("project")) ? params.get("project") : projects[0]?.id);
  const project = projects.find(p => p.id === projectId);
  const [originsDirty, setOriginsDirty] = useState(false), [originsBusy, setOriginsBusy] = useState(false);
  const network = embeddedNetwork || (params.get("network") === "PUBLIC" ? "PUBLIC" : "TESTNET");
  const [editingMainnet, setEditingMainnet] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState(false);
  useEffect(() => { setEditingPolicy(false); setEditingMainnet(false); }, [network, projectId]);
  const [activationBusy, setActivationBusy] = useState(false);
  const [data, setData] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [confirmClose, setConfirmClose] = useState(false);
  const [leaveTo, setLeaveTo] = useState("/");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState("");
  const { notification, setError, setNotice, dismiss } = useActionFeedback();
  const [fieldErrors, setFieldErrors] = useState({});
  const scope = useRef(0);
  const [now, setNow] = useState(Date.now);
  const [refreshAttempt, setRefreshAttempt] = useState(0);
  const [uncertainActivation, setUncertainActivation] = useState(false);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const base = `/projects/${encodeURIComponent(projectId || "")}`;
  const load = useCallback(async signal => {
    return apiRequest(`/projects/${encodeURIComponent(projectId)}/tenants`, { accessToken, signal });
  }, [accessToken, projectId]);
  useEffect(() => {
    const controller = new AbortController();
    scope.current++;
    setBusy(""); setUncertainActivation(false); setConfirmClose(false); setEditingMainnet(false); setEditingPolicy(false);
    setData(null); setFieldErrors({}); setError(""); setNotice(""); setForm(emptyForm);
    if (projectId) {
      setLoading(true);
      load(controller.signal).then(value => { if (!controller.signal.aborted) setData(value); })
        .catch(e => { if (!controller.signal.aborted) setError(e.message); })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }
    return () => controller.abort();
  }, [load, projectId, loadAttempt, setError, setNotice]);

  const row = data?.tenants.find(t => t.network === network);
  const state = row?.state;
  const status = state?.status;
  const draftRow = network === "PUBLIC" && status === "draft";
  const verification = draftRow ? row.state?.domainVerification : null;
  const domainVerified = verification?.status === "verified" && verification.dns.expiresAt > now;
  const editable = !row || (draftRow && editingMainnet) || editingPolicy;
  const policyChange = state?.change?.action === "policy" ? state.change : null;
  const policyInProgress = policyChange && !["confirmed", "failed", "cancelled"].includes(policyChange.status);
  const canEditPolicy = ["active", "suspended"].includes(status) && !data?.sandbox && (!policyChange || ["pending_domain", "verified", "confirmed", "failed", "cancelled"].includes(policyChange.status));
  const baselineForm = draftRow ? { ...emptyForm, rpId: row.config.rpId, origins: row.config.origins.join("\n"), authority: row.config.authority === project?.paymaster ? "" : row.config.authority, deployment: row.config.authority === project?.paymaster ? "managed" : "own" } : emptyForm;
  useEffect(() => {
    if (row?.state?.status === "draft") setForm({ ...emptyForm, rpId: row.config.rpId, origins: row.config.origins.join("\n"), authority: row.config.authority === project?.paymaster ? "" : row.config.authority, deployment: row.config.authority === project?.paymaster ? "managed" : "own" });
  }, [row, project?.paymaster]);
  const localForm = network === "TESTNET" && form.localDevelopment;
  const localPolicy = row?.config.localDevelopment === true;
  const validPort = /^[1-9][0-9]{0,4}$/.test(form.port) && Number(form.port) <= 65535;
  const localOrigin = validPort ? new URL(`http://localhost:${form.port}`).origin : "";
  const canConfigure = data?.networks.includes(network);
  const review = data?.productionRequest?.status;
  const expired = state?.dns && state.dns.expiresAt <= now;
  const phase = policyInProgress ? policyChange.status === "pending_domain" ? 1 : 2 : status === "active" ? 3 : !status ? 0 : status === "pending_domain" ? 1 : 2;
  async function run(name, path, body = {}) {
    if (busy) return;
    const currentScope = scope.current;
    setBusy(name); setError(""); setFieldErrors({}); setNotice("");
    try {
      const result = await apiRequest(base + path, { method: "POST", accessToken, body });
      const isTenant = !!(result?.config && result?.id);
      const next = isTenant ? null : result?.tenants ? result : await load();
      if (currentScope !== scope.current) return;
      // The action already returns the verified current row. A second read must
      // not turn a successful action into an apparent failure.
      setData(previous => isTenant ? { ...previous, tenants: [...previous.tenants.filter(item => item.id !== result.id), result] } : next);
      if (name === "save-draft") setEditingMainnet(false);
      if (name === "update-policy") setEditingPolicy(false);
      const current = result?.state || next?.tenants.find(item => item.network === network)?.state;
      if (["update-policy", "verify-policy", "request-reactivation"].includes(name)) {
        if (network === "TESTNET" && current?.change?.selfService) {
          const submitted = current.change.status === "submitted", confirmed = current.change.status === "confirmed";
          const preparing = current.change.status === "preparing";
          setNotice({ tone: confirmed ? undefined : "info", title: confirmed ? "Domain update confirmed" : submitted ? "Domain update submitted" : preparing ? "Preparing domain update" : "Testnet update ready",
            message: confirmed ? "The new domain policy is confirmed for future wallets." : submitted ? "We’ll check for network confirmation. No manual approval is needed." : preparing ? "The update is being prepared. Continue update can safely resume it." : "Review the domain and origins, then activate the update. No manual approval is needed." });
          return;
        }
        setNotice({ tone: "info", title: name === "update-policy" ? "Domain update saved" : name === "verify-policy" ? "New domain verified" : "Reactivation requested",
          message: name === "update-policy" ? "Complete verification below. Your current domain remains active." : name === "verify-policy" ? "Request reactivation to register the new policy version." : "SocketFi must authorize this policy revision. The current domain stays active until confirmation." });
        return;
      }
      if (name === "refresh" && current?.change?.action === "policy" && !["confirmed", "failed", "cancelled"].includes(current.change.status)) {
        setNotice({ tone: "info", title: "Status refreshed", message: "Your domain update is still in progress. The current configuration remains active." });
        return;
      }
      setNotice({ tone: ["preparing", "submitted", "approved"].includes(current?.status) ? "info" : undefined, title: name === "save-draft" ? "Mainnet configuration saved" : name === "verify-production" ? "Domain ownership verified" : name === "refresh" ? "Status refreshed" : name === "request-access" ? "Request received" : current?.status === "active" ? "Domain active" : "Setup updated",
        message: name === "save-draft" ? "Add the TXT record below, then verify your domain." : name === "verify-production" ? "Your domain is verified. Continue with Mainnet access provisioning." : name === "request-access" ? "We’ve received your Mainnet access provisioning request." : current?.status === "active" ? "Your domain configuration is registered and up to date." : ["preparing", "submitted", "approved"].includes(current?.status) ? "Activation is pending. We’ll check for network confirmation." : "Your configuration has been saved. Continue with the next step below." });
    } catch (e) {
      if (currentScope === scope.current) {
        const fields = ["create", "save-draft", "update-policy"].includes(name) ? Object.fromEntries(Object.entries(e.fieldErrors || {}).filter(([key]) => ["rpId", "origins", "authority"].includes(key))) : {};
        setFieldErrors(fields);
        const unknown = name === "activate" && (!e.status || e.status >= 500 || ["REQUEST_CHANGED", "conflict"].includes(e.code));
        if (unknown) {
          setUncertainActivation(true);
          setNotice({ tone: "info", title: "Checking activation", message: "Confirmation is taking longer than expected. We’re checking the existing request; you don’t need to activate again." });
        } else setError(Object.keys(fields).length ? "" : e.message);
      }
    }
    finally { if (currentScope === scope.current) setBusy(""); }
  }
  useEffect(() => {
    if (!row || data?.sandbox || (!uncertainActivation && !["preparing", "submitted"].includes(status) && policyChange?.status !== "submitted") || busy) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const result = await apiRequest(`${base}/tenants/${row.id}/refresh`, { method: "POST", accessToken, body: {}, signal: controller.signal });
        if (!controller.signal.aborted) {
          setData(previous => ({ ...previous, tenants: previous.tenants.map(item => item.id === result.id ? result : item) }));
          setUncertainActivation(false);
          if (result.state?.status === "active" && (!result.state.change || result.state.change.status === "confirmed")) { setError(""); setNotice({ title: "Domain active", message: "Your domain configuration has been confirmed on the network." }); }
        }
      } catch (error) { if (!controller.signal.aborted) { setError(error.message); setRefreshAttempt(value => value + 1); } }
    }, uncertainActivation ? 2000 : 5000);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [row, status, policyChange?.status, data?.sandbox, busy, base, accessToken, load, refreshAttempt, uncertainActivation, setError, setNotice]);
  function update(key, value) {
    setForm(old => ({ ...old, [key]: value })); setError(""); setNotice("");
    setFieldErrors(old => {
      if (key === "localDevelopment") return {};
      const next = { ...old }; delete next[key];
      if (key === "rpId" || key === "port") delete next.origins;
      return next;
    });
  }
  const hasDraft = originsDirty || (editable && Object.keys(emptyForm).some(key => form[key] !== baselineForm[key]));
  useEffect(() => { onDirtyChange?.(hasDraft); }, [hasDraft, onDirtyChange]);
  useEffect(() => { onBusyChange?.(!!busy || originsBusy || activationBusy); }, [busy, originsBusy, activationBusy, onBusyChange]);
  useEffect(() => () => { onDirtyChange?.(false); onBusyChange?.(false); }, [onDirtyChange, onBusyChange]);
  useEffect(() => {
    if (!hasDraft) return;
    const warn = event => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasDraft]);
  const managedUnavailable = !editingPolicy && form.deployment === "managed" && !project?.paymaster;
  const authority = editingPolicy ? row.config.authority : form.deployment === "managed" ? project?.paymaster || "" : form.authority.trim();
  function editPolicy() {
    const config = policyInProgress ? policyChange.config : row.config;
    setForm({ ...emptyForm, rpId: config.rpId, origins: config.origins.join("\n"), authority: config.authority,
      localDevelopment: !!config.localDevelopment, port: config.localDevelopment ? new URL(config.origins[0]).port || "80" : "5173" });
    setEditingPolicy(true); dismiss(); setFieldErrors({});
  }
  function submit(event) {
    event.preventDefault();
    if (managedUnavailable) return;
    if (!authority) { setFieldErrors({ authority: "Enter your deployment authority." }); return; }
    if (editingPolicy) {
      if (localForm && !validPort) { setFieldErrors({ port: "Enter a port between 1 and 65535." }); return; }
      const config = localForm ? { network, rpId: "localhost", origins: [localOrigin], authority, localDevelopment: true }
        : { network, rpId: form.rpId.trim(), origins: form.origins.split(/\n/).map(v => v.trim()).filter(Boolean), authority };
      void run("update-policy", `/tenants/${row.id}/policy`, { config, expectedRevision: row.revision });
      return;
    }
    if (localForm) {
      if (!validPort) { setFieldErrors({ port: "Enter a port between 1 and 65535." }); setError(""); return; }
      void run("create", "/tenants", { network, rpId: "localhost", origins: [localOrigin], authority, localDevelopment: true });
      return;
    }
    const origins = form.origins.split(/\n/).map(v => v.trim()).filter(Boolean);
    if (network === "PUBLIC") {
      void run("save-draft", "/production-draft", { network, rpId: form.rpId.trim(), origins, authority, expectedRevision: row?.revision || 0 });
    } else void run("create", "/tenants", { network, rpId: form.rpId.trim(), origins, authority });
  }
  function action(name) {
    if (!canConfigure || !data.availableNetworks?.includes(network)) { setError("Registration on this network requires provisioned access and a production-enabled console."); return; }
    void run(name, `/tenants/${row.id}/${name}`, ["verify-policy", "request-reactivation"].includes(name) ? { expectedRevision: row.revision } : {}); }
  const progress = label => <>{busy ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : null}{busy ? "Please wait…" : label}</>;

  return <div className="mx-auto max-w-5xl pb-12">
    <ActionNotification notification={notification} onDismiss={dismiss} />
    {confirmClose && <ModalShell title="Discard domain setup?" description="Your unsaved configuration will be discarded. Existing domain registrations stay unchanged." onClose={() => setConfirmClose(false)}><div className="flex flex-wrap justify-end gap-3"><Button variant="secondary" onClick={() => setConfirmClose(false)}>Keep editing</Button><Button onClick={() => navigate(leaveTo)}>Discard changes</Button></div></ModalShell>}
    {!embeddedProjectId && <>
    <div className="mb-5 flex items-center justify-between gap-3"><Button variant="ghost" className="-ml-3" disabled={!!busy} onClick={() => { const destination = projectId ? `/projects/${projectId}` : "/"; if (hasDraft) { setLeaveTo(destination); setConfirmClose(true); } else navigate(destination); }}><ArrowLeft aria-hidden="true" className="h-4 w-4" />{projectId ? "Back to project" : "Back to projects"}</Button>{projectId && <Button variant="ghost" aria-label="Close project" title="Close project" className="h-11 w-11 shrink-0 !p-0" disabled={!!busy} onClick={() => { setLeaveTo("/"); if (hasDraft) setConfirmClose(true); else navigate("/"); }}><X aria-hidden="true" className="h-5 w-5" /></Button>}</div>
    <PageHeader eyebrow={project?.name || "Authentication"} title="Domains & origins" description="Manage app URLs and custom passkey sign-in in one place." />
    </>}
    {!projects.length ? <div className="console-card mt-8 p-8 text-center"><Globe2 className="mx-auto h-7 w-7 text-slate-400" /><h2 className="mt-4 font-semibold">Create a project first</h2><p className="mt-2 text-sm text-slate-500">Each domain configuration belongs to one project and network.</p><Button className="mt-5" onClick={openCreateProject}>Create project</Button></div> : <>
      {!embeddedProjectId && <div className="mt-7"><Select label="Project" showLabel value={projectId} disabled={!!busy} onChange={value => setParams({ project: value })} className="sm:w-80" options={projects.map(project => ({ value: project.id, label: project.name }))} /></div>}
      {project && <ApplicationOrigins key={projectId} project={project} accessToken={accessToken} onSaved={updateProject} disabled={!!busy} onDirtyChange={setOriginsDirty} onBusyChange={setOriginsBusy} />}
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-sm font-semibold">Your app’s passkey domain</h2><p className="mt-1 text-xs leading-5 text-slate-500">Configure your RP ID and permitted origins for each network.</p></div><div aria-label="Domain network" role="group" className="inline-flex shrink-0 rounded-xl bg-slate-100 p-1">{[["TESTNET","Testnet"],["PUBLIC","Mainnet"]].map(([value,label]) => <button key={value} type="button" aria-pressed={network===value} disabled={!!busy || originsBusy || activationBusy} onClick={() => { if(value===network) return; if(onNetworkChange) onNetworkChange(value); else { const destination=`/projects/${encodeURIComponent(projectId)}?view=domains&network=${value}`; if(hasDraft) { setLeaveTo(destination); setConfirmClose(true); } else navigate(destination); } }} className={`min-h-10 flex-1 rounded-lg px-5 text-sm font-semibold transition ${network===value ? "bg-white text-slate-950 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}>{label}</button>)}</div></div>
      {loading ? <div role="status" className="console-card mt-6 flex items-center gap-3 p-8 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Loading domain setup…</div> : !data ? <Button variant="secondary" className="mt-5" onClick={() => setLoadAttempt(value => value + 1)}>Try again</Button> : <>
        {data.sandbox && <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Local sandbox: DNS checks and activation are simulated. No contract is deployed.</div>}
        {!canConfigure && network !== "PUBLIC" ? <ProductionAccess status={review} busy={!!busy} sandbox={data.sandbox} onRequest={() => run("request-access", "/production-access")} onSimulate={() => run("simulate-access", "/production-access/simulate")} /> : <>
          {!editingPolicy && (policyInProgress || network !== "PUBLIC" || (!editable && !draftRow)) ? <ol aria-label="Setup progress" className="my-7 grid grid-cols-3 gap-2">{[policyInProgress ? "Update" : "Configure", (policyInProgress ? policyChange.config?.localDevelopment : localForm || localPolicy) ? "Review" : "Verify domain", policyInProgress ? "Reactivate" : "Activate"].map((label, index) => <li key={label} aria-current={phase === index ? "step" : undefined} className={`flex items-center gap-2 text-xs font-semibold sm:text-sm ${phase >= index ? "text-socket-900" : "text-slate-400"}`}><span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${phase > index ? "bg-emerald-50 text-emerald-700" : phase === index ? "bg-socket-900 text-white" : "bg-slate-100"}`}>{phase > index ? <Check className="h-4 w-4" /> : index + 1}</span>{label}</li>)}</ol> : <p className="my-5 text-xs leading-5 text-slate-500">{editingPolicy ? "Update configuration · Verify domain · Reactivate" : draftRow ? "Mainnet configuration · Separate from Testnet" : "Configure Mainnet, verify your domain, then provision access."}</p>}
          {editable ? <form onSubmit={submit} className="console-card p-6 sm:p-8"><div className="mb-7"><h2 className="text-lg font-semibold">{editingPolicy ? "Update passkey domain" : network === "PUBLIC" ? "Mainnet passkey domain" : "Configure your passkey domain"}</h2><p className="mt-2 text-sm leading-6 text-slate-500">{editingPolicy ? "The new policy applies to future wallets after activation. Existing wallets keep their original passkey domain. Keep the old sign-in origin available for those users." : "Register your RP ID and the origins where your users create and use passkeys."}</p></div><div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]"><div className="min-w-0 space-y-5">
            {network === "TESTNET" && <label className="flex cursor-pointer items-center justify-between gap-5 rounded-xl border border-slate-200 bg-slate-50 p-4"><span><span className="block text-sm font-semibold text-slate-900">Use localhost</span><span className="mt-1 block text-xs leading-5 text-slate-500">Develop on your computer. No domain or DNS setup needed.</span></span><span className="relative shrink-0"><input type="checkbox" role="switch" aria-label="Use localhost" checked={localForm} onChange={e => update("localDevelopment", e.target.checked)} disabled={!!busy} className="peer sr-only" /><span aria-hidden="true" className="block h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-socket-800 peer-focus-visible:ring-4 peer-focus-visible:ring-indigo-200" /><span aria-hidden="true" className="absolute left-1 top-1 h-4 w-4 rounded-full bg-white shadow-sm transition peer-checked:translate-x-5" /></span></label>}
            <Field error={fieldErrors.rpId} label="Passkey domain (RP ID)" placeholder="example.com" value={localForm ? "localhost" : form.rpId} readOnly={localForm} onChange={e => update("rpId", e.target.value)} required maxLength={253} autoCapitalize="none" spellCheck={false} disabled={!!busy} />
            {localForm ? <div className="space-y-4"><div className="max-w-48"><Field error={fieldErrors.port || fieldErrors.origins} label="Local port" inputMode="numeric" value={form.port} onChange={e => update("port", e.target.value)} required maxLength={5} placeholder="5173" disabled={!!busy} /></div><div><p className="text-sm font-semibold text-slate-800">Allowed website origin</p><output aria-label="Local website origin" className="mt-2 block break-all rounded-xl bg-slate-50 px-4 py-3 font-mono text-sm text-slate-800">{localOrigin || "Enter a valid port"}</output><p className="mt-2 text-xs leading-5 text-slate-500">Use this exact URL in your browser. Localhost passkeys are for testing and cannot be used on your production domain.</p></div></div> : <div><TextArea label="Passkey origins" error={fieldErrors.origins} rows={3} required placeholder="https://app.example.com" value={form.origins} onChange={e => update("origins", e.target.value)} disabled={!!busy} aria-describedby="tenant-origins-help" /><p id="tenant-origins-help" className="mt-2 text-xs leading-5 text-slate-500">Exact HTTPS URLs within your RP ID, one per line. This policy is enforced on-chain; changing app URLs above does not change it.</p>{compatibleOrigins(project?.domains, form.rpId).length > 0 && <Button variant="ghost" className="mt-2 -ml-3" disabled={!!busy} onClick={() => update("origins", compatibleOrigins(project.domains, form.rpId).join("\n"))}>Use matching app origins</Button>}</div>}
            </div><div className="min-w-0 border-t border-slate-100 pt-6 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">{editingPolicy ? <div><h3 className="text-sm font-semibold">Deployment authority</h3><p className="mt-2 text-sm leading-6 text-slate-500">Your existing authority is retained for this domain update.</p><div className="mt-3 flex min-w-0 items-center gap-2"><code className="min-w-0 flex-1 truncate text-xs" title={authority}>{authority}</code><CopyButton value={authority} compact /></div></div> : <><Select label="Account deployment" showLabel value={form.deployment} disabled={!!busy} onChange={value => { update("deployment", value); setFieldErrors(old => ({ ...old, authority: undefined })); }} options={[{ value: "managed", label: "SocketFi-managed" }, { value: "own", label: "My own authority" }]} />
              {form.deployment === "own" ? <div className="mt-4"><Field error={fieldErrors.authority} label="Deployment authority" placeholder="G… or C…" value={form.authority} onChange={e => update("authority", e.target.value)} required maxLength={56} autoCapitalize="none" spellCheck={false} disabled={!!busy} /></div> : <div className="mt-4 rounded-xl bg-slate-50 p-4"><p className="text-sm font-medium">Managed paymaster</p><p className="mt-2 text-sm leading-6 text-slate-500">Sponsors eligible fees and authorizes wallet deployment. It cannot access or spend users’ funds.</p>{project?.paymaster && <div className="mt-3 flex min-w-0 items-center gap-2"><code title={project.paymaster} className="min-w-0 flex-1 truncate text-xs">{project.paymaster}</code><CopyButton value={project.paymaster} compact /></div>}{managedUnavailable ? <p role="status" className="mt-3 border-t border-slate-200 pt-3 text-sm leading-6 text-slate-600">A managed account is created automatically for your project.</p> : fieldErrors.authority && <p role="alert" className="mt-2 text-sm text-red-700">{fieldErrors.authority}</p>}</div>}
              {managedUnavailable && <ManagedAccountSetup key={projectId} project={project} accessToken={accessToken} onReady={updateProject} />}
              {form.deployment === "own" && <p className="mt-3 text-xs leading-5 text-slate-500">Approves new deployments only. Fee sponsorship is configured separately.</p>}</>}</div>
          </div><div className="mt-8 flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">{editingPolicy && <Button variant="secondary" disabled={!!busy} onClick={() => { setEditingPolicy(false); dismiss(); setFieldErrors({}); }}>Cancel update</Button>}<Button type="submit" disabled={!!busy || managedUnavailable}>{progress(editingPolicy ? "Save domain update" : network === "PUBLIC" ? "Continue to domain verification" : localForm ? "Review local setup" : "Continue to verification")}</Button></div></form> : draftRow ? <>
            <ProductionDomainVerification row={row} now={now} busy={!!busy} onVerify={() => run("verify-production", "/production-domain/verify")} onRenew={() => run("save-draft", "/production-draft", { ...row.config, expectedRevision: row.revision || 0 })} onEdit={() => { dismiss(); setEditingMainnet(true); }} />
            {domainVerified && <ProjectActivation project={project} data={data} accessToken={accessToken} onRefresh={() => setLoadAttempt(value => value+1)} onUpdated={setData} onBusyChange={setActivationBusy} onNavigate={() => setLoadAttempt(value => value+1)} />}
          </> : <>
            <section className="console-card overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:px-7"><div><div className="flex items-center gap-2"><Globe2 className="h-4 w-4 text-slate-400" /><div>{policyInProgress && <p className="mb-1 text-xs font-medium text-slate-500">Current domain</p>}<h2 className="break-all text-lg font-semibold">{row.config.rpId}</h2></div></div><p className={`mt-1 text-xs font-semibold ${status === "active" ? "text-emerald-700" : "text-slate-500"}`}>{expired ? "Verification expired" : labels[status] || "Setup pending"}{data.sandbox && status === "active" ? " · simulated" : ""}</p></div><div className="flex flex-wrap gap-2">{canEditPolicy && !policyInProgress && <Button variant="secondary" disabled={!!busy} onClick={editPolicy}>Update domain</Button>}<Button variant="secondary" disabled={!!busy || !state} onClick={() => action("refresh")}><RefreshCw className={`h-4 w-4 ${busy === "refresh" ? "animate-spin" : ""}`} />Refresh status</Button></div></div>
              <dl className="grid gap-6 p-5 sm:grid-cols-2 sm:px-7"><div><dt className="text-xs font-semibold text-slate-500">Allowed origins</dt><dd className="mt-2 space-y-1 text-sm text-slate-800">{row.config.origins.map(origin => <div className="break-all" key={origin}>{origin}</div>)}</dd></div><div className="min-w-0"><dt className="text-xs font-semibold text-slate-500">Deployment authority</dt><dd className="mt-2 flex min-w-0 items-center gap-2"><span title={row.config.authority} className="min-w-0 truncate font-mono text-xs">{row.config.authority}</span><CopyButton value={row.config.authority} compact /></dd></div></dl>
              {row.stale && <p className="px-5 pb-5 text-xs text-slate-500 sm:px-7">Last saved status · {new Date(row.updatedAt).toLocaleString()}. Refresh to check the latest result.</p>}
            </section>
            {policyChange && <DomainPolicyUpdate change={policyChange} network={network} now={now} busy={busy} onEdit={editPolicy}
              onVerify={() => action("verify-policy")} onRequest={() => action("request-reactivation")} />}
            {state?.dns && !expired && <section className="console-card mt-5 p-5 sm:p-7"><h3 className="font-semibold">Add this DNS TXT record</h3><p className="mt-2 text-sm leading-6 text-slate-500">Open your domain provider’s DNS settings, add the record below, then verify. DNS updates can take time.</p><div className="mt-5 space-y-3">{[["Type", "TXT"], ["Name", state.dns.name], ["Value", state.dns.value]].map(([label, value]) => <div key={label} className="flex items-start gap-3 rounded-xl bg-slate-50 p-3"><span className="w-12 shrink-0 pt-1 text-xs font-semibold text-slate-500">{label}</span><code className="min-w-0 flex-1 break-all pt-1 text-xs leading-5 text-slate-800">{value}</code><CopyButton value={value} compact /></div>)}</div><p className="mt-3 text-xs text-slate-500">Expires {new Date(state.dns.expiresAt).toLocaleString()}.</p><div className="mt-6 flex justify-end"><Button disabled={!!busy} onClick={() => action("verify")}>{progress(data.sandbox ? "Simulate DNS verification" : "Verify domain")}</Button></div></section>}
            {(!state || expired) && <div className="console-card mt-5 flex flex-wrap items-center justify-between gap-4 p-6"><p className="text-sm text-slate-600">{expired ? "Request a fresh verification record to continue." : localPolicy ? "Your local setup is saved. Resume to check its status." : "Your setup is saved. Resume to retrieve its verification record."}</p><Button disabled={!!busy} onClick={() => action("resume")}>{progress("Resume setup")}</Button></div>}
            {status === "verified" && !uncertainActivation && <div className="console-card mt-5 p-6"><h3 className="font-semibold">{localPolicy ? "Ready for local development" : "Your domain is verified"}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{localPolicy ? "No DNS verification is needed. Activate to register this project’s localhost policy on Testnet. The exact origin above will be enforced." : "Activate this configuration to allow new smart accounts on Testnet."}</p><div className="mt-5 flex justify-end"><Button disabled={!!busy || uncertainActivation} onClick={() => action("activate")}>{progress(data.sandbox ? "Simulate Testnet activation" : "Activate on Testnet")}</Button></div></div>}
            {status === "pending_review" && <div className="console-card mt-5 p-6"><h3 className="font-semibold">Mainnet access provisioning</h3><p className="mt-2 text-sm leading-6 text-slate-500">SocketFi is completing domain registration and business verification. Refresh the status to check provisioning progress.</p>{data.sandbox && <Button className="mt-5" variant="secondary" disabled={!!busy} onClick={() => action("simulate-approval")}>Simulate Mainnet provisioning</Button>}</div>}
            {(uncertainActivation || ["preparing", "submitted", "approved"].includes(status)) && <p role="status" className="mt-5 text-sm leading-6 text-slate-600">Waiting for network confirmation. This page checks automatically while open. You can safely return later; do not create a second request.</p>}
            {status === "failed" && <div className="console-card mt-5 p-6"><p className="text-sm text-slate-600">The activation did not complete. Check the status before retrying the existing request.</p><Button className="mt-4" variant="secondary" disabled={!!busy} onClick={() => action("retry")}>{progress("Retry setup")}</Button></div>}
            {status === "active" && !data.sandbox && <TenantIntegrationDetails tenantId={state.id} factory={state.factory} network={network} />}
            {state?.transactionHash && <a className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-socket-800" target="_blank" rel="noreferrer" href={`https://stellar.expert/explorer/${network === "PUBLIC" ? "public" : "testnet"}/tx/${state.transactionHash}`}>View transaction<ExternalLink className="h-4 w-4" /></a>}
          </>}
        </>}
      </>}
    </>}
  </div>;
}
