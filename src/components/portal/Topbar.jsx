import { BookOpen, ChevronDown, Menu, Plus } from "lucide-react";
import Button from "../ui/Button";
import BrandMark from "./BrandMark";

export default function Topbar({ user, selectedProject, onCreate, canCreate, setMobileMenuOpen }) {
  const initials = (user?.name || user?.email || "D").split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  return <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl lg:px-8"><div className="flex h-[72px] items-center justify-between gap-4">
    <div className="flex min-w-0 items-center gap-3"><button type="button" aria-label="Open navigation" onClick={() => setMobileMenuOpen(true)} className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm hover:bg-slate-50 lg:hidden"><Menu className="h-5 w-5" /></button><div className="lg:hidden"><BrandMark compact /></div><div className="hidden min-w-0 lg:block"><p className="text-xs font-medium text-slate-400">Workspace</p><p className="truncate text-sm font-semibold text-slate-800">{selectedProject?.name || user?.company || "Developer workspace"}</p></div></div>
    <div className="flex items-center gap-2 sm:gap-3"><a href="https://docs.socket.fi" target="_blank" rel="noopener noreferrer" className="hidden min-h-[42px] items-center gap-2 rounded-xl px-3 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 md:flex"><BookOpen className="h-4 w-4" /> Docs</a>{canCreate ? <Button onClick={onCreate}><Plus className="h-4 w-4" /><span className="hidden sm:inline">Create project</span><span className="sm:hidden">Create</span></Button> : null}<button type="button" className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 pr-2 text-left shadow-sm hover:bg-slate-50" aria-label="Workspace account"><span className="grid h-8 w-8 place-items-center rounded-lg bg-socket-900 text-xs font-bold text-white">{initials}</span><ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" /></button></div>
  </div></header>;
}
