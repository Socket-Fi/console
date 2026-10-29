import { useNavigate, useOutletContext } from "react-router-dom";
import { ArrowUpRight, BookOpen, Boxes, CircleCheck, KeyRound, Plus, ShieldCheck } from "lucide-react";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import EmptyProjects from "../components/portal/EmptyProjects";
import ProjectRow from "../components/portal/ProjectRow";

export default function ProjectsPage() {
  const navigate = useNavigate();
  const { projects, loading, error, maxProjects, openCreateProject, user } = useOutletContext();
  const used = projects.length;
  const configuredOrigins = projects.reduce((total, project) => total + String(project.domains || "").split(",").filter((origin) => origin.trim()).length, 0);
  const paymasters = projects.filter((project) => project.paymaster || project.paymasterAddress || project.paymasterAccountId || project.paymasterWalletAddress).length;

  return <div>
    <section className="premium-panel relative overflow-hidden rounded-[24px] px-6 py-8 text-white shadow-xl shadow-indigo-950/10 sm:px-9 sm:py-10">
      <div className="absolute -right-20 -top-32 h-80 w-80 rounded-full border border-white/10 bg-socket-mint/[0.06]" />
      <div className="absolute bottom-0 right-16 h-32 w-32 translate-y-1/2 rounded-full bg-socket-mint/10 blur-2xl" />
      <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
        <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-socket-mint">Developer control plane</p><h1 className="mt-3 max-w-2xl text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">Good to see you, {user?.name?.split(" ")[0] || "developer"}.</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-white/55 sm:text-base">Configure embedded smart accounts, trusted origins, credentials, and project paymasters from one workspace.</p></div>
        <Button onClick={openCreateProject} className="!bg-white !text-socket-900 hover:!bg-indigo-50"><Plus className="h-4 w-4" /> New project</Button>
      </div>
    </section>

    <section className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Stat icon={Boxes} label="Active projects" value={`${used} / ${maxProjects}`} note={`${maxProjects - used} slots available`} />
      <Stat icon={ShieldCheck} label="Trusted origins" value={configuredOrigins} note="Across active projects" />
      <Stat icon={KeyRound} label="Credentials" value={used} note="One active client per project" />
      <Stat icon={CircleCheck} label="Paymasters" value={paymasters} note="Provisioned project accounts" />
    </section>

    <section className="mt-9">
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="console-label">Integrations</p><h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-slate-950">Projects</h2><p className="mt-1 text-sm text-slate-500">Applications authorized to use SocketFi infrastructure.</p></div><a href="https://docs.socket.fi" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-socket-900 hover:text-socket-800"><BookOpen className="h-4 w-4" /> Integration guide <ArrowUpRight className="h-4 w-4" /></a></div>
      {loading ? <ProjectSkeleton /> : error ? <Alert>{error}</Alert> : projects.length === 0 ? <EmptyProjects onCreate={openCreateProject} /> : <div className="console-card overflow-hidden"><div className="hidden grid-cols-[1.5fr_.65fr_1.1fr_.8fr_auto] gap-4 border-b border-slate-100 bg-slate-50/70 px-6 py-3 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 md:grid"><span>Application</span><span>Status</span><span>Allowed origins</span><span>SDK</span><span /></div>{projects.map((project) => <ProjectRow key={project.id} project={project} onOpen={(id) => navigate(`/projects/${id}`)} />)}</div>}
    </section>
  </div>;
}

function Stat({ icon: Icon, label, value, note }) { return <article className="console-card p-5"><div className="flex items-start justify-between"><div><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">{value}</p></div><span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-socket-900"><Icon className="h-[18px] w-[18px]" /></span></div><p className="mt-3 text-xs text-slate-400">{note}</p></article> }
function ProjectSkeleton() { return <div className="console-card space-y-3 p-5" aria-label="Loading projects"><div className="h-14 animate-pulse rounded-xl bg-slate-100" /><div className="h-14 animate-pulse rounded-xl bg-slate-100" /></div> }
