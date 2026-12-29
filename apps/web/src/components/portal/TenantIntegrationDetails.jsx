import { useState } from "react";
import { ChevronDown, Code2, ExternalLink } from "lucide-react";
import CopyButton from "../ui/CopyButton";

export default function TenantIntegrationDetails({ tenantId, factory, network }) {
  const [expanded, setExpanded] = useState(false);
  const fields = [["Tenant ID", tenantId, "Identifies this project’s domain configuration."], ["Factory contract", factory, "Deploys accounts for this configuration."]].filter(([, value]) => value);
  return <section aria-label="Integration details" className="console-card mt-5 overflow-hidden">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-7">
      <div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-50 text-slate-500"><Code2 aria-hidden="true" className="h-4 w-4" /></span><div><h3 className="text-sm font-semibold text-slate-950">Integration details</h3><p className="mt-0.5 text-xs text-slate-500">{network === "PUBLIC" ? "Mainnet" : "Testnet"} configuration</p></div></div>
      <a href="https://docs.socket.fi" target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-socket-800">Integration guide<ExternalLink aria-hidden="true" className="h-3.5 w-3.5" /></a>
    </header>
    <dl className="divide-y divide-slate-100 px-5 sm:px-7">{fields.map(([label, value, hint]) => <div key={label} className="flex items-center justify-between gap-4 py-4">
      <div className="min-w-0"><dt className="text-xs font-medium text-slate-500">{label}</dt><dd className="mt-1.5"><code title={value} aria-label={label + ": " + value} className="block truncate font-mono text-sm text-slate-800">{value.slice(0, 10)}…{value.slice(-8)}</code><span className="sr-only">{hint}</span></dd></div>
      <CopyButton value={value} label={`Copy ${label.toLowerCase()}`} compact />
    </div>)}</dl>
    <div className="border-t border-slate-100 px-5 py-2 sm:px-7"><button type="button" aria-expanded={expanded} aria-controls="tenant-full-identifiers" onClick={() => setExpanded(value => !value)} className="inline-flex min-h-10 items-center gap-2 text-xs font-medium text-slate-600 hover:text-slate-950">{expanded ? "Hide full identifiers" : "Show full identifiers"}<ChevronDown aria-hidden="true" className={`h-3.5 w-3.5 transition-transform motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`} /></button>
      {expanded && <div id="tenant-full-identifiers" className="space-y-3 pb-4">{fields.map(([label, value]) => <label key={label} className="block text-xs text-slate-500">{label}<input aria-label={`Full ${label.toLowerCase()}`} readOnly value={value} onFocus={event => event.target.select()} className="mt-2 block w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200" /></label>)}</div>}
    </div>
  </section>;
}
