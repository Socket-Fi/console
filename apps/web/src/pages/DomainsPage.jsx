import { useNavigate, useOutletContext } from "react-router-dom";
import { ArrowRight, Globe2, ShieldCheck, TriangleAlert } from "lucide-react";

export default function DomainsPage() {
  const navigate = useNavigate();
  const { projects } = useOutletContext();
  const configured = projects.flatMap((project) => origins(project.domains).map((origin) => ({ origin, project })));
  const missing = projects.filter((project) => origins(project.domains).length === 0);
  return <div>
    <header><p className="console-label">Security boundary</p><h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-4xl">Allowed origins</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">Review the exact browser origins configured per project. Origins are managed on each project so authorization remains explicitly scoped.</p></header>
    <div className="mt-8 grid gap-4 sm:grid-cols-2"><Summary icon={ShieldCheck} label="Configured origins" value={configured.length} tone="green" /><Summary icon={TriangleAlert} label="Projects without origins" value={missing.length} /></div>
    <section className="console-card mt-6 overflow-hidden"><div className="border-b border-slate-100 px-6 py-5"><h2 className="font-semibold text-slate-950">Origin inventory</h2><p className="mt-1 text-xs text-slate-500">Exact scheme, host, and port combinations trusted by your projects.</p></div>{configured.length ? <div>{configured.map(({ origin, project }) => <button key={`${project.id}-${origin}`} onClick={() => navigate(`/projects/${project.id}`)} className="group flex w-full items-center gap-4 border-b border-slate-100 px-6 py-4 text-left last:border-0 hover:bg-slate-50"><span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-socket-900"><Globe2 className="h-[18px] w-[18px]" /></span><span className="min-w-0 flex-1"><span className="block truncate font-mono text-xs font-semibold text-slate-800">{origin}</span><span className="mt-1 block text-xs text-slate-400">{project.name}</span></span><ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-1 group-hover:text-socket-900" /></button>)}</div> : <div className="px-6 py-14 text-center"><p className="font-semibold text-slate-900">No origins configured</p><p className="mt-2 text-sm text-slate-500">Add an exact origin from a project’s settings.</p></div>}</section>
    <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5"><p className="text-sm font-semibold text-amber-950">Keep production origins exact</p><p className="mt-1 text-xs leading-5 text-amber-800">Avoid wildcards. Register HTTPS production origins separately from localhost development origins.</p></div>
  </div>;
}
function origins(value) { return String(value || "").split(",").map((item) => item.trim()).filter(Boolean); }
function Summary({ icon: Icon, label, value, tone }) { return <article className="console-card flex items-center gap-4 p-5"><span className={`grid h-11 w-11 place-items-center rounded-xl ${tone === "green" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}><Icon className="h-5 w-5" /></span><div><p className="text-2xl font-semibold text-slate-950">{value}</p><p className="text-xs text-slate-500">{label}</p></div></article> }
