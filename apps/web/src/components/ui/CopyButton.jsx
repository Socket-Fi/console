import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "../../lib/utils";

export default function CopyButton({ value, compact = false, label = "Copy" }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function copy(event) {
    event?.stopPropagation?.();
    try {
      await navigator.clipboard.writeText(value || "");
      setCopied(true); setFailed(false);
      setTimeout(() => setCopied(false), 1200);
    } catch { setFailed(true); }
  }

  return (
    <button
      type="button"
      onClick={copy}
      disabled={!value}
      aria-label={failed ? "Copy failed. Select the text to copy manually." : copied ? "Copied" : label}
      title={failed ? "Select the text to copy manually." : label}
      className={cn(
        "inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-500 hover:bg-slate-50 disabled:opacity-50",
        compact ? "min-h-10 min-w-10 justify-center p-2" : "min-h-10 px-3 py-2"
      )}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {!compact ? (copied ? "Copied" : "Copy") : null}
    </button>
  );
}
