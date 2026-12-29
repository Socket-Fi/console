import { cn } from "../../lib/utils";
import { Loader2 } from "lucide-react";

export default function Button({ children, className, variant = "primary", loading = false, type = "button", disabled = false, ...props }) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" &&
          "bg-socket-900 text-white shadow-sm hover:bg-socket-800",
        variant === "dark" && "bg-slate-950 text-white hover:bg-slate-800",
        variant === "secondary" &&
          "border border-slate-200 bg-white text-slate-700 shadow-sm hover:border-slate-300 hover:bg-slate-50",
        variant === "ghost" && "text-slate-600 hover:bg-slate-100",
        variant === "danger" &&
          "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
        className
      )}
    >
      {loading && <Loader2 aria-hidden="true" className="h-4 w-4 shrink-0 animate-spin" />}{children}
    </button>
  );
}
