import { Check } from "lucide-react";
import { cn } from "../../lib/utils";

export default function AppTypeOption({ value, selected, icon: Icon, title, description, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onClick(value)}
      className={cn(
        "flex w-full items-start gap-4 rounded-xl border p-4 text-left transition",
        selected
          ? "border-indigo-400 bg-indigo-50"
          : "border-slate-200 bg-white hover:bg-slate-50"
      )}
    >
      <div
        className={cn(
          "rounded-xl p-3",
          selected ? "bg-socket-900 text-white" : "bg-slate-100 text-slate-600"
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="flex-1">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-slate-900">{title}</p>
          {selected ? <Check className="h-4 w-4 text-socket-900" /> : null}
        </div>
        <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
      </div>
    </button>
  );
}
