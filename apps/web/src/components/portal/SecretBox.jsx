import CopyButton from "../ui/CopyButton";
import { cn } from "../../lib/utils";

export default function SecretBox({ label, value, danger }) {
  return (
    <div
      className={cn(
        "rounded-xl border p-4",
        danger ? "border-indigo-200 bg-indigo-50" : "border-slate-200 bg-slate-50"
      )}
    >
      <p
        className={cn(
          "text-xs font-semibold uppercase tracking-[0.14em]",
          danger ? "text-indigo-600" : "text-slate-400"
        )}
      >
        {label}
      </p>
      <div className="mt-2 flex items-center justify-between gap-3">
        <code
          className={cn(
            "min-w-0 flex-1 break-all text-sm font-medium",
            danger ? "text-slate-900" : "text-slate-900"
          )}
        >
          {value}
        </code>
        <CopyButton value={value} />
      </div>
    </div>
  );
}
