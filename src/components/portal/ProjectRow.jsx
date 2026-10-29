import { ArrowRight, Code2, Smartphone } from "lucide-react";
import { maskKey } from "../../lib/utils";

export default function ProjectRow({ project, onOpen }) {
  const isNative = project.appType === "react-native";
  const origins = String(project.domains || "").split(",").map((item) => item.trim()).filter(Boolean);
  return <button type="button" onClick={() => onOpen(project.id)} className="group grid w-full gap-4 border-b border-slate-100 px-5 py-5 text-left transition last:border-b-0 hover:bg-slate-50 md:grid-cols-[1.5fr_.65fr_1.1fr_.8fr_auto] md:items-center md:px-6">
    <div className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-socket-950 text-sm font-bold text-socket-mint">{project.name?.slice(0, 1)?.toUpperCase()}</span><div className="min-w-0"><h3 className="truncate text-sm font-semibold text-slate-900">{project.name}</h3><p className="mt-1 truncate font-mono text-[11px] text-slate-400">{maskKey(project.clientId)}</p></div></div>
    <div><span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{project.status || "Live"}</span></div>
    <p className="truncate text-xs text-slate-500">{origins.length ? `${origins[0]}${origins.length > 1 ? ` +${origins.length - 1}` : ""}` : "Not configured"}</p>
    <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">{isNative ? <Smartphone className="h-4 w-4 text-socket-800" /> : <Code2 className="h-4 w-4 text-socket-800" />}{isNative ? "React Native" : "React"}</div>
    <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-1 group-hover:text-socket-900" />
  </button>;
}
