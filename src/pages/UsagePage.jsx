import { useOutletContext } from "react-router-dom";
import { Activity, BarChart3, Clock3, Radio, ShieldCheck } from "lucide-react";

export default function UsagePage() {
  const { projects } = useOutletContext();
  return <div>
    <PageHeading eyebrow="Observability" title="Usage" copy="Monitor the projects connected to your workspace. Request-level analytics will appear here when telemetry is enabled for the control plane." />
    <div className="mt-8 grid gap-4 md:grid-cols-3"><Metric icon={Activity} label="Active projects" value={projects.length} /><Metric icon={ShieldCheck} label="Configured origins" value={projects.reduce((sum, p) => sum + splitOrigins(p.domains).length, 0)} /><Metric icon={Radio} label="Analytics stream" value="Not connected" text /></div>
    <section className="console-card mt-6 overflow-hidden"><div className="border-b border-slate-100 px-6 py-5"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-socket-900"><BarChart3 className="h-5 w-5" /></span><div><h2 className="font-semibold text-slate-950">Request activity</h2><p className="mt-0.5 text-xs text-slate-500">No fabricated data is shown.</p></div></div></div><div className="grid min-h-[320px] place-items-center px-6 py-12 text-center"><div><span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400"><Clock3 className="h-5 w-5" /></span><h3 className="mt-4 font-semibold text-slate-900">Telemetry is not connected yet</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">Authentication attempts, transaction requests, latency, and error rates require server-side event aggregation before they can be presented accurately.</p></div></div></section>
  </div>;
}
function splitOrigins(value) { return String(value || "").split(",").map((item) => item.trim()).filter(Boolean); }
function Metric({ icon: Icon, label, value, text }) { return <article className="console-card p-5"><Icon className="h-5 w-5 text-socket-800" /><p className="mt-6 text-xs font-semibold text-slate-500">{label}</p><p className={`${text ? "text-lg" : "text-3xl"} mt-2 font-semibold tracking-tight text-slate-950`}>{value}</p></article> }
function PageHeading({ eyebrow, title, copy }) { return <header><p className="console-label">{eyebrow}</p><h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-4xl">{title}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">{copy}</p></header> }
