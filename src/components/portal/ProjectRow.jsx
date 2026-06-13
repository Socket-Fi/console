import { ChevronRight, Code2, HelpCircle, MoreHorizontal, Smartphone } from "lucide-react";
import CopyButton from "../ui/CopyButton";
import { maskKey } from "../../lib/utils";

export default function ProjectRow({ project, onOpen }) {
  const isReactNative = project.appType === "react-native";

  return (
    <button
      type="button"
      onClick={() => onOpen(project.id)}
      className="group grid w-full grid-cols-1 items-center gap-4 rounded-2xl border border-transparent bg-white px-5 py-5 text-left shadow-sm transition hover:border-blue-100 hover:shadow-md md:grid-cols-[1.4fr_0.7fr_1fr_0.8fr_0.8fr_auto]"
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h3 className="truncate text-base font-semibold text-slate-900">
            {project.name}
          </h3>
          <HelpCircle className="h-4 w-4 text-slate-300" />
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
          <span className="font-mono">{maskKey(project.clientId)}</span>
          <CopyButton value={project.clientId} compact />
        </div>
      </div>

      <div>
        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">
          {project.status || "Live"}
        </span>
      </div>

      <div className="truncate text-sm text-slate-500">
        {project.domains || "Development mode"}
      </div>

      <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-100 text-violet-600">
          {isReactNative ? <Smartphone className="h-4 w-4" /> : <Code2 className="h-4 w-4" />}
        </span>
        {isReactNative ? "React Native" : "React"}
      </div>

      <div className="text-sm text-slate-400">No requests yet</div>

      <div className="flex items-center justify-end gap-2 text-slate-400">
        <MoreHorizontal className="h-5 w-5" />
        <ChevronRight className="h-4 w-4 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
      </div>
    </button>
  );
}
