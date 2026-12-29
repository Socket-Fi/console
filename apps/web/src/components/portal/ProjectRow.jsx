import { ArrowRight } from "lucide-react";

export default function ProjectRow({ project, onOpen }) {
  const active = project.status === "live";
  const origins = String(project.domains || "").split(/[,\n]/).map((item) => item.trim()).filter(Boolean);
  return <button type="button" onClick={() => onOpen(project.id)} className="group grid w-full grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-3 border-b border-slate-100 px-5 py-5 text-left transition last:border-b-0 hover:bg-slate-50 md:grid-cols-[minmax(0,1.6fr)_minmax(0,.65fr)_minmax(0,1.2fr)_1rem] md:items-center md:px-6">
    <div className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-socket-950 text-sm font-bold text-socket-mint">{project.name?.slice(0, 1)?.toUpperCase()}</span><div className="min-w-0"><h3 className="truncate text-sm font-semibold text-slate-900">{project.name}</h3><p className="mt-1 truncate font-mono text-[11px] text-slate-400">{project.identifier}</p></div></div>
    <div className="col-start-1 row-start-2 md:col-auto md:row-auto"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}><span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"}`} />{active ? "Active" : "Disabled"}</span></div>
    <p className="col-span-2 row-start-3 truncate text-xs text-slate-500 md:col-span-1 md:row-auto">{origins.length ? `${origins[0]}${origins.length > 1 ? ` +${origins.length - 1}` : ""}` : "Website origins not set"}</p>
    <ArrowRight className="col-start-2 row-start-1 h-4 w-4 self-center text-slate-300 md:col-auto md:row-auto transition group-hover:translate-x-1 group-hover:text-socket-900" />
  </button>;
}
