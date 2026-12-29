import { useId } from "react";
import { cn } from "../../lib/utils";
import FieldError from "./FieldError";

export default function TextArea({ label, hint, error, id, className, ...props }) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const description = [props["aria-describedby"], error ? errorId : null].filter(Boolean).join(" ") || undefined;
  return <div>
    <label htmlFor={inputId} className="mb-2 flex items-center justify-between gap-3">
      <span className="text-sm font-semibold text-slate-800">{label}</span>
      {hint ? <span className="text-xs text-slate-400">{hint}</span> : null}
    </label>
    <textarea {...props} id={inputId} aria-invalid={error ? true : props["aria-invalid"]} aria-describedby={description}
      className={cn("min-h-[96px] resize-none w-full rounded-xl border bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400",
        error ? "border-rose-300 focus:border-rose-400 focus:ring-4 focus:ring-rose-100" : "border-slate-200 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100", className)} />
    <FieldError id={errorId}>{error}</FieldError>
  </div>;
}
