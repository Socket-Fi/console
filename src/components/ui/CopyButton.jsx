import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "../../lib/utils";

export default function CopyButton({ value, compact = false }) {
  const [copied, setCopied] = useState(false);

  async function copy(event) {
    event?.stopPropagation?.();
    await navigator.clipboard.writeText(value || "");
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }

  return (
    <button
      type="button"
      onClick={copy}
      disabled={!value}
      className={cn(
        "inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-500 hover:bg-slate-50 disabled:opacity-50",
        compact ? "p-1.5" : "px-3 py-2"
      )}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {!compact ? (copied ? "Copied" : "Copy") : null}
    </button>
  );
}
