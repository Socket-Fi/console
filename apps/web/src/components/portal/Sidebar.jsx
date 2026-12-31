import { useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { CreditCard, BarChart3, BookOpen, ExternalLink, Globe2, HelpCircle, Layers3, LogOut, Settings, X } from "lucide-react";
import { cn } from "../../lib/utils";
import BrandMark from "./BrandMark";

const items = [["/", "Projects", Layers3], ["/usage", "Analytics", BarChart3], ["/domains", "Domains & origins", Globe2], ["/billing", "Billing", CreditCard], ["/settings", "Account settings", Settings]];

export default function Sidebar({ onLogout, mobileMenuOpen, setMobileMenuOpen }) {
  const { pathname } = useLocation();
  const panel = useRef(null);
  useEffect(() => {
    const element = panel.current;
    const media = window.matchMedia("(min-width: 1024px)");
    let release = () => {};
    const sync = () => {
      release();
      const main = document.getElementById("console-main");
      const mobile = !media.matches;
      element.inert = mobile && !mobileMenuOpen;
      if (!mobile || !mobileMenuOpen) { release = () => {}; return; }
      const previousFocus = document.activeElement;
      const previousOverflow = document.body.style.overflow;
      const previousInert = main?.inert;
      if (main) main.inert = true;
      document.body.style.overflow = "hidden";
      const focusable = () => [...element.querySelectorAll('a[href], button:not(:disabled)')].filter(item => item.getClientRects().length);
      focusable()[0]?.focus();
      const onKey = event => {
        if (event.key === "Escape") { event.preventDefault(); setMobileMenuOpen(false); }
        if (event.key !== "Tab") return;
        const list = focusable(), first = list[0], last = list.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      };
      document.addEventListener("keydown", onKey);
      release = () => {
        document.removeEventListener("keydown", onKey);
        document.body.style.overflow = previousOverflow;
        if (main) main.inert = previousInert;
        if (previousFocus?.isConnected) previousFocus.focus();
      };
    };
    sync(); media.addEventListener("change", sync);
    return () => { release(); media.removeEventListener("change", sync); element.inert = false; };
  }, [mobileMenuOpen, setMobileMenuOpen]);
  return <>
    {mobileMenuOpen ? <button type="button" aria-label="Close navigation" className="fixed inset-0 z-40 bg-socket-950/60 backdrop-blur-sm lg:hidden" onClick={() => setMobileMenuOpen(false)} /> : null}
    <aside ref={panel} id="console-navigation" aria-label="Console navigation" style={{ top: "var(--console-banner-height, 0px)", height: "calc(100dvh - var(--console-banner-height, 0px))" }} className={cn("fixed left-0 z-50 flex w-[min(286px,calc(100vw-32px))] overflow-hidden shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 text-slate-900 shadow-2xl transition-transform duration-300 lg:sticky lg:w-[240px] lg:translate-x-0 lg:shadow-none", mobileMenuOpen ? "translate-x-0" : "-translate-x-full")}>
      <div className="flex shrink-0 items-center justify-between px-2"><BrandMark /><button type="button" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-900 lg:hidden"><X className="h-5 w-5" /></button></div>
      <div className="my-5 min-h-0 flex-1 overflow-y-auto overscroll-contain" data-navigation-scroll><div className="px-3"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Workspace</p></div>
      <nav aria-label="Workspace" className="mt-3 space-y-1">{items.map(([to, label, Icon]) => <NavLink key={to} aria-current={to === "/" && pathname.startsWith("/projects/") ? "page" : undefined} to={to} end={to === "/"} onClick={() => setMobileMenuOpen(false)} className={({ isActive }) => cn("group flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-semibold transition", (isActive || (to === "/" && pathname.startsWith("/projects/"))) ? "border-indigo-100 bg-indigo-50 text-socket-900" : "border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-950")}><Icon className={cn("h-[18px] w-[18px]", "text-slate-400 group-hover:text-slate-600")} /> {label}</NavLink>)}</nav></div>
      <div className="shrink-0 space-y-1 border-t border-slate-200 pt-4">
        <a href="https://docs.socket.fi" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-950"><BookOpen className="h-4 w-4" /> Documentation <ExternalLink className="ml-auto h-3.5 w-3.5 opacity-40" /></a>
        <a href="mailto:info@socket.fi" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-950"><HelpCircle className="h-4 w-4" /> Support</a>
        <button onClick={() => { setMobileMenuOpen(false); onLogout(); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-950"><LogOut className="h-4 w-4" /> Sign out</button>
      </div>
    </aside>
  </>;
}
