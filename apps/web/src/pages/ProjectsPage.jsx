import { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { Plus, Search, Layers3, ArrowUpRight } from "lucide-react";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import ProjectRow from "../components/portal/ProjectRow";

export default function ProjectsPage() {
  const navigate = useNavigate();
  const { projects, loading, error, openCreateProject, reloadProjects } = useOutletContext();
  const [search, setSearch] = useState("");
  const visible = projects.filter(p => `${p.name} ${p.identifier}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="mx-auto max-w-6xl">
    <PageHeader eyebrow="Workspace" title="Projects" description="Manage the applications you are building with SocketFi." action={<Button onClick={openCreateProject} disabled={loading}><Plus className="h-4 w-4" />Create project</Button>} />
    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <label className="relative block sm:w-80"><Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" /><input aria-label="Search projects" type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search projects" className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm" /></label><p role="status" className="text-xs text-slate-500">{!loading && !error && `${visible.length} of ${projects.length} projects`}</p>
    </div>
    <section className="mt-5">
      {loading ? <div role="status" className="console-card space-y-3 p-5"><span className="sr-only">Loading projects</span>{[1,2,3].map(i => <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}</div> : error ? <div className="space-y-4"><Alert>{error}</Alert><Button variant="secondary" onClick={reloadProjects}>Try again</Button></div> : !visible.length ? <div className="console-card px-6 py-16 text-center"><Layers3 className="mx-auto h-8 w-8 text-slate-400" /><h2 className="mt-5 text-lg font-semibold">{projects.length ? "No matching projects" : "Your next application starts here"}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">{projects.length ? "Try a different project name or identifier." : "Create a project, save your credentials, then configure how users sign in."}</p>{projects.length > 0 && <Button variant="ghost" className="mt-4" onClick={() => { setSearch(""); }}>Clear filters</Button>}</div> : <div className="console-card overflow-hidden"><div className="hidden grid-cols-[minmax(0,1.6fr)_minmax(0,.65fr)_minmax(0,1.2fr)_1rem] gap-4 border-b border-slate-100 bg-slate-50 px-6 py-3 text-xs font-medium text-slate-500 md:grid"><span>Project</span><span>Status</span><span>Website origins</span><span /></div>{visible.map(project => <ProjectRow key={project.id} project={project} onOpen={id => navigate(`/projects/${id}`)} />)}</div>}
    </section>
    <a href="https://docs.socket.fi" target="_blank" rel="noreferrer" className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-socket-900">Explore the integration guide<ArrowUpRight className="h-4 w-4" /></a>
  </div>;
}
