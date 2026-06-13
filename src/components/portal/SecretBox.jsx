import CopyButton from "../ui/CopyButton";
import { cn } from "../../lib/utils";

export default function SecretBox({ label, value, danger }) {
  return (
    <div
      className={cn(
        "rounded-xl border p-4",
        danger ? "border-rose-200 bg-rose-50" : "border-slate-200 bg-slate-50"
      )}
    >
      <p
        className={cn(
          "text-xs font-semibold uppercase tracking-[0.14em]",
          danger ? "text-rose-400" : "text-slate-400"
        )}
      >
        {label}
      </p>
      <div className="mt-2 flex items-center justify-between gap-3">
        <code
          className={cn(
            "truncate text-sm font-semibold",
            danger ? "text-rose-900" : "text-slate-900"
          )}
        >
          {value}
        </code>
        <CopyButton value={value} />
      </div>
    </div>
  );
}
