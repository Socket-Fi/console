import { useNavigate, useOutletContext } from "react-router-dom";
import { AlertCircle, ExternalLink } from "lucide-react";
import Alert from "../components/ui/Alert";
import EmptyProjects from "../components/portal/EmptyProjects";
import ProjectRow from "../components/portal/ProjectRow";

export default function ProjectsPage() {
  const navigate = useNavigate();
  const { projects, loading, error, maxProjects, openCreateProject } =
    useOutletContext();
  const used = projects.length;

  return (
    <div>
      <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-950">
            My projects
          </h1>
          <div className="mt-2 flex items-center gap-2 text-sm text-slate-400">
            <span>
              {used} of {maxProjects} projects used
            </span>
            <AlertCircle className="h-4 w-4" />
          </div>
        </div>

        <a
          href="https://docs.socket.fi/getting-started/overview"
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[54px] items-center justify-between gap-8 rounded-2xl bg-white px-5 text-sm font-semibold text-slate-500 shadow-sm hover:text-[#2f5be8]"
        >
          <span className="border-l-4 border-blue-200 pl-4">
            How to get started
          </span>
          <ExternalLink className="h-4 w-4 text-[#2f5be8]" />
        </a>
      </div>

      <div className="mb-4 hidden grid-cols-[1.4fr_0.7fr_1fr_0.8fr_0.8fr_auto] gap-4 px-5 text-xs font-semibold text-slate-400 md:grid">
        <span>Name</span>
        <span>Status</span>
        <span>Whitelist</span>
        <span>SDK</span>
        <span>Requests today</span>
        <span />
      </div>

      {loading ? (
        <div className="rounded-2xl bg-white p-6 text-sm text-slate-500 shadow-sm">
          Loading projects...
        </div>
      ) : error ? (
        <Alert>{error}</Alert>
      ) : projects.length === 0 ? (
        <EmptyProjects onCreate={openCreateProject} />
      ) : (
        <div className="space-y-3">
          {projects.map((project) => (
            <ProjectRow
              key={project.id}
              project={project}
              onOpen={(id) => navigate(`/projects/${id}`)}
            />
          ))}
        </div>
      )}

      {used >= maxProjects ? (
        <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <p className="text-sm font-semibold text-slate-950">
            Project limit reached
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Upgrade or archive an unused project to create another integration.
          </p>
        </div>
      ) : null}
    </div>
  );
}
