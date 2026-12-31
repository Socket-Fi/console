import { useEffect, useState } from "react";
import { Check, ArrowRight, RefreshCw } from "lucide-react";
import { apiRequest } from "../../lib/api";
import Button from "../ui/Button";
import ActionNotification from "../ui/ActionNotification";
import useActionFeedback from "../../lib/useActionFeedback";
import ProductionAccess from "./ProductionAccess";
export default function ProjectActivation({ project, data, error, accessToken, onRefresh, onUpdated, onBusyChange, onNavigate }) {
  const [busy, setBusy] = useState(false);
  const { notification, dismiss, setError, setNotice } = useActionFeedback();
  useEffect(() => { onBusyChange?.(busy); }, [busy, onBusyChange]);
  useEffect(() => () => onBusyChange?.(false), [onBusyChange]);
  const domainPath = `/projects/${encodeURIComponent(project.id)}?network=PUBLIC&view=domains`;
  async function requestAccess() {
    if (busy) return; setBusy(true); dismiss();
    try { const result = await apiRequest(`/projects/${encodeURIComponent(project.id)}/production-access`, { method: "POST", accessToken, body: {} }); onUpdated(result); setNotice({ title: "Request submitted", message: "Your Mainnet provisioning request has been submitted." }); }
    catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  async function beginVerification(row) {
    if (busy) return; setBusy(true); dismiss();
    try { await apiRequest(`/projects/${encodeURIComponent(project.id)}/tenants/${encodeURIComponent(row.id)}/resume`, { method: "POST", accessToken, body: {} }); onNavigate(domainPath); }
    catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  if (error) return <section className="console-card mt-7 p-6"><h2 className="font-semibold">Provisioning status unavailable</h2><p className="mt-2 text-sm text-slate-500">Refresh to check your Mainnet access.</p><Button className="mt-4" variant="secondary" onClick={onRefresh}>Try again</Button></section>;
  if (!data) return <p role="status" className="mt-7 text-sm text-slate-500">Loading Mainnet activation…</p>;
  const approved = data.networks.includes("PUBLIC") || project.networks?.includes("PUBLIC");
  const serverEnabled = data.availableNetworks?.includes("PUBLIC");
  const row = data.tenants.find(item => item.network === "PUBLIC");
  const status = row?.state?.status;
  return <div className="mt-7"><ActionNotification notification={notification} onDismiss={dismiss} />
    {!approved ? <><ProductionAccess status={data.productionRequest?.status} busy={busy} onRequest={requestAccess} /></> : <section className="console-card p-6 sm:p-8"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><Check className="h-5 w-5" /></span><h2 className="mt-4 text-lg font-semibold">{status === "active" ? "Your Mainnet domain is active" : "Mainnet access provisioned"}</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">{status === "active" ? "Your registered Mainnet domain is ready for account deployment. Testnet settings remain separate." : !row ? "Save your Mainnet passkey domain and origins to continue." : status === "draft" ? "Continue with on-chain registration of this configuration. The registration service will issue its own DNS record to validate the exact factory policy. Testnet remains unchanged." : status === "pending_review" ? "Your domain is verified and Mainnet activation is being provisioned." : "Continue domain verification and check the registration status."}</p>
      {!serverEnabled && <p className="mt-4 text-xs leading-5 text-slate-500">This server submits to Testnet only. Your Mainnet draft is saved; registration requires a production-enabled console server.</p>}
      <div className="mt-6 flex flex-wrap gap-3">{status === "draft" ? <Button disabled={busy || !serverEnabled} loading={busy} onClick={() => beginVerification(row)}>Continue to registration<ArrowRight className="h-4 w-4" /></Button> : status !== "active" && <Button variant="secondary" disabled={busy} onClick={() => onNavigate(domainPath)}>View domain setup<ArrowRight className="h-4 w-4" /></Button>}<Button variant="ghost" disabled={busy} onClick={onRefresh}><RefreshCw className="h-4 w-4" />Refresh access</Button></div>
    </section>}
  </div>;
}
