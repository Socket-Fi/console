import { Link } from "react-router-dom";
const sections = [["overview", "Overview"], ["credentials", "Credentials"], ["domains", "Domains & origins"], ["settings", "Project settings"]];
export default function ProjectTabs({ projectId, active, network, disabled, onNavigate }) {
  return <nav aria-label="Project sections" className="mt-7 grid grid-cols-2 border-b border-slate-200 sm:flex sm:gap-4">
    {sections.map(([key, label]) => {
      const query = new URLSearchParams({ network, ...(key === "overview" ? {} : { view: key }) });
      const path = `/projects/${encodeURIComponent(projectId)}?${query}`;
      return <Link key={key} to={path} aria-current={active === key ? "page" : undefined} aria-disabled={disabled || undefined}
        onClick={event => {
          if (disabled) { event.preventDefault(); return; }
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault(); onNavigate(path);
        }} className={`flex min-h-12 items-center justify-center border-b-2 px-3 py-3 text-center text-sm font-semibold transition sm:justify-start ${disabled ? "cursor-wait opacity-50" : ""} ${active === key ? "border-socket-900 text-socket-900" : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-900"}`}>{label}</Link>;
    })}
  </nav>;
}
