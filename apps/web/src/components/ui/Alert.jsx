import { cn } from "../../lib/utils";

export default function Alert({ type = "error", children }) {
  const styles = {
    error: "border-rose-100 bg-rose-50 text-rose-700",
    success: "border-emerald-100 bg-emerald-50 text-emerald-700",
    warning: "border-amber-100 bg-amber-50 text-amber-800",
    info: "border-blue-100 bg-blue-50 text-blue-700",
  };

  return (
    <div role={type === "error" ? "alert" : "status"} className={cn("rounded-xl border px-4 py-3 text-sm leading-6", styles[type])}>
      {children}
    </div>
  );
}
