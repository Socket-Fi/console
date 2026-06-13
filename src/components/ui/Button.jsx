import { cn } from "../../lib/utils";

export default function Button({ children, className, variant = "primary", ...props }) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" &&
          "bg-[#2f5be8] text-white shadow-sm hover:bg-[#254bcc]",
        variant === "dark" && "bg-slate-950 text-white hover:bg-slate-800",
        variant === "secondary" &&
          "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
        variant === "ghost" && "text-slate-600 hover:bg-slate-100",
        variant === "danger" &&
          "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
        className
      )}
    >
      {children}
    </button>
  );
}
