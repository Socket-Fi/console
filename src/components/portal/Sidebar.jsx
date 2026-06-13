import { NavLink } from "react-router-dom";
import {
  BarChart3,
  BookOpen,
  Globe,
  HelpCircle,
  Layers3,
  LogOut,
  ServerCog,
  Settings,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "../../lib/utils";

const items = [
  ["/", "Projects", Layers3],
  ["/usage", "Usage", BarChart3],
  // ["/api", "Advanced API", ServerCog],
  ["/domains", "Domains", Globe],
  ["/settings", "Settings", Settings],
];

export default function Sidebar({
  onLogout,
  mobileMenuOpen,
  setMobileMenuOpen,
}) {
  return (
    <>
      {mobileMenuOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          "fixed left-0 top-0 z-50 flex h-screen w-[280px] shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 shadow-2xl transition-transform duration-300 lg:static lg:w-[238px] lg:translate-x-0 lg:shadow-none",
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2f5be8] text-white">
              <Wallet className="h-4 w-4" />
            </div>
            <div>
              <p className="text-base font-bold tracking-tight text-[#2f5be8]">
                SocketFi
              </p>
              <p className="text-xs text-slate-400">Developer API</p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-10 space-y-1">
          {items.map(([to, label, Icon]) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                cn(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition",
                  isActive
                    ? "bg-blue-50 text-[#2f5be8]"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                )
              }
            >
              <Icon className="h-4 w-4" /> {label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto space-y-2 border-t border-slate-100 pt-4">
          <a
            href="/docs"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#2f5be8] hover:bg-blue-50"
          >
            <BookOpen className="h-4 w-4" /> Docs
          </a>
          <a
            href="mailto:support@socket.fi"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#2f5be8] hover:bg-blue-50"
          >
            <HelpCircle className="h-4 w-4" /> Support
          </a>
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              onLogout();
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
