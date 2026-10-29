import { NavLink } from "react-router-dom";
import { BarChart3, BookOpen, ExternalLink, Globe2, HelpCircle, Layers3, LogOut, Settings, X } from "lucide-react";
import { cn } from "../../lib/utils";
import BrandMark from "./BrandMark";

const items = [["/", "Projects", Layers3], ["/usage", "Usage", BarChart3], ["/domains", "Origins", Globe2], ["/settings", "Workspace", Settings]];

export default function Sidebar({ onLogout, mobileMenuOpen, setMobileMenuOpen }) {
  return <>
    {mobileMenuOpen ? <button type="button" aria-label="Close navigation" className="fixed inset-0 z-40 bg-socket-950/60 backdrop-blur-sm lg:hidden" onClick={() => setMobileMenuOpen(false)} /> : null}
    <aside className={cn("fixed left-0 top-0 z-50 flex h-screen w-[286px] shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 text-slate-900 shadow-2xl transition-transform duration-300 lg:sticky lg:w-[252px] lg:translate-x-0 lg:shadow-none", mobileMenuOpen ? "translate-x-0" : "-translate-x-full")}>
      <div className="flex items-center justify-between px-2"><BrandMark /><button type="button" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-900 lg:hidden"><X className="h-5 w-5" /></button></div>
      <div className="mt-9 px-3"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Workspace</p></div>
      <nav className="mt-3 space-y-1">{items.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === "/"} onClick={() => setMobileMenuOpen(false)} className={({ isActive }) => cn("group flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-semibold transition", isActive ? "border-slate-300 bg-slate-50 text-slate-950 shadow-sm" : "border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-950")}><Icon className={cn("h-[18px] w-[18px]", "text-slate-400 group-hover:text-slate-600")} /> {label}</NavLink>)}</nav>
      <div className="mx-2 mt-7 rounded-2xl border border-slate-200 bg-slate-50 p-4"><div className="flex items-center gap-2 text-emerald-700"><span className="h-2 w-2 rounded-full bg-emerald-500" /><span className="text-xs font-bold">Console operational</span></div><p className="mt-2 text-xs leading-5 text-slate-500">Project configuration is served by SocketFi’s control plane.</p></div>
      <div className="mt-auto space-y-1 border-t border-slate-200 pt-4">
        <a href="https://docs.socket.fi" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-950"><BookOpen className="h-4 w-4" /> Documentation <ExternalLink className="ml-auto h-3.5 w-3.5 opacity-40" /></a>
        <a href="mailto:support@socket.fi" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-950"><HelpCircle className="h-4 w-4" /> Support</a>
        <button onClick={() => { setMobileMenuOpen(false); onLogout(); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-950"><LogOut className="h-4 w-4" /> Sign out</button>
      </div>
    </aside>
  </>;
}
