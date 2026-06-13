import { Menu, Plus } from "lucide-react";
import Button from "../ui/Button";

export default function Topbar({ user, selectedProject, onCreate, canCreate, setMobileMenuOpen }) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-[#f4f6fb]/85 px-4 py-4 backdrop-blur lg:px-8">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Open navigation"
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 shadow-sm hover:bg-slate-50 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="hidden text-sm text-slate-500 sm:block">
            console.socket.fi
          </span>
        </div>
        <div className="flex items-center gap-3">
          {canCreate ? (
            <Button onClick={onCreate}>
              <Plus className="h-4 w-4" /> Create project
            </Button>
          ) : null}
          <div className="hidden rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 sm:block">
            {selectedProject?.name || user.company}
          </div>
        </div>
      </div>
    </header>
  );
}
