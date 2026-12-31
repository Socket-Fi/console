import { Check, RefreshCw } from "lucide-react";
import Button from "../ui/Button";
import CopyButton from "../ui/CopyButton";
export default function ProductionDomainVerification({ row, now, busy, onVerify, onRenew, onEdit }) {
  const verification = row.state?.domainVerification;
  const expired = !verification || verification.dns.expiresAt <= now;
  const verified = verification?.status === "verified" && !expired;
  return <section className="console-card mt-6 p-5 sm:p-7">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-medium text-slate-500">Mainnet · {row.config.rpId}</p><h2 className="mt-2 text-lg font-semibold">{verified ? "Domain ownership verified" : expired ? "Generate a domain verification record" : "Verify your domain"}</h2></div><Button variant="ghost" disabled={busy} onClick={onEdit}>Edit configuration</Button></div>
    {verified ? <div className="mt-4 flex items-start gap-3 text-sm leading-6 text-slate-600"><Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" /><p>Your DNS record confirms domain control. You can request Mainnet access provisioning below. No contract has been deployed.</p></div> : expired ? <p className="mt-3 text-sm leading-6 text-slate-500">Your configuration is saved. Generate a fresh TXT record to verify domain ownership.</p> : <><p className="mt-3 text-sm leading-6 text-slate-500">Add this TXT record with your domain provider, then select Verify domain. DNS updates can take time.</p><dl className="mt-5 space-y-3">{[["Type", "TXT"], ["Name", verification.dns.name], ["Value", verification.dns.value]].map(([label,value]) => <div key={label} className="flex items-start gap-3 rounded-xl bg-slate-50 p-3"><dt className="w-12 shrink-0 pt-1 text-xs font-semibold text-slate-500">{label}</dt><dd className="min-w-0 flex-1 break-all pt-1 font-mono text-xs leading-5">{value}</dd><CopyButton compact value={value} /></div>)}</dl><p className="mt-3 text-xs text-slate-500">Record expires {new Date(verification.dns.expiresAt).toLocaleString()}.</p></>}
    {!verified && <div className="mt-6 flex justify-end"><Button disabled={busy} loading={busy} onClick={expired ? onRenew : onVerify}>{expired ? <><RefreshCw className="h-4 w-4" />Generate new record</> : "Verify domain"}</Button></div>}
  </section>;
}
