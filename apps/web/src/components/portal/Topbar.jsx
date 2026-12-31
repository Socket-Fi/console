import { BookOpen, Menu, Plus } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import Button from "../ui/Button";
import BrandMark from "./BrandMark";

export default function Topbar({ user, selectedProject, onCreate, canCreate, setMobileMenuOpen }) {
  const { pathname } = useLocation();
  const section = pathname.startsWith("/projects/") ? "Projects" : ({ "/": "Projects", "/domains": "Domains & origins", "/usage": "Analytics", "/settings": "Account settings", "/billing": "Billing" }[pathname] || "Console");
  const initials = (user?.name || user?.email || "D").split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  return <header style={{ top: "var(--console-banner-height, 0px)" }} className="sticky z-20 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl lg:px-8"><div className="flex h-16 items-center justify-between gap-4">
    <div className="flex min-w-0 items-center gap-3"><button type="button" aria-label="Open navigation" aria-controls="console-navigation" onClick={() => setMobileMenuOpen(true)} className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm hover:bg-slate-50 lg:hidden"><Menu className="h-5 w-5" /></button><div className="lg:hidden"><BrandMark compact /></div><div className="hidden min-w-0 lg:block"><p className="truncate text-xs font-medium text-slate-500">{user?.company || "Developer workspace"}</p><p className="truncate text-sm font-semibold text-slate-800">{section}{selectedProject ? ` / ${selectedProject.name}` : ""}</p></div></div>
    <div className="flex items-center gap-2 sm:gap-3"><a href="https://docs.socket.fi" target="_blank" rel="noopener noreferrer" className="hidden min-h-[42px] items-center gap-2 rounded-xl px-3 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 md:flex"><BookOpen className="h-4 w-4" /> Docs</a>{canCreate ? <Button onClick={onCreate}><Plus className="h-4 w-4" /><span className="hidden sm:inline">Create project</span><span className="sm:hidden">Create</span></Button> : null}<Link to="/settings" className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 pr-2 text-left shadow-sm hover:bg-slate-50" aria-label="Account settings"><span className="grid h-8 w-8 place-items-center rounded-lg bg-socket-900 text-xs font-bold text-white">{initials}</span><span className="hidden text-xs font-semibold text-slate-600 sm:inline">Account</span></Link></div>
  </div></header>;
}
