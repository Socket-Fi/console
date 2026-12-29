import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export default function ModalShell({ children, title = "Project settings", description, onClose, blockClose = false }) {
  const dialog = useRef(null);
  const latest = useRef({ onClose, blockClose });
  latest.current = { onClose, blockClose };
  const titleId = useId();
  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const root = document.getElementById("root"), previousInert = root?.inert;
    if (root) root.inert = true;
    document.body.style.overflow = "hidden";
    const focusable = () => [...dialog.current.querySelectorAll('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]')].filter(el => el.getClientRects().length);
    (dialog.current.querySelector("input:not(:disabled)") || focusable()[0] || dialog.current).focus();
    function keydown(event) {
      if (event.key === "Escape") { event.preventDefault(); if (!latest.current.blockClose) latest.current.onClose(); }
      if (event.key !== "Tab") return;
      const list = focusable(), first = list[0], last = list.at(-1);
      if (!first) { event.preventDefault(); dialog.current.focus(); }
      else if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", keydown);
    return () => {
      document.removeEventListener("keydown", keydown);
      document.body.style.overflow = previousOverflow;
      if (root) root.inert = previousInert;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);
  return createPortal(<div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/40 p-2 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={event => { if (event.target === event.currentTarget && !blockClose) onClose(); }}>
    <section ref={dialog} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="max-h-[92dvh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white shadow-2xl">
      <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-100 bg-white p-5 sm:px-7">
        <div><h2 id={titleId} className="text-xl font-semibold tracking-tight text-slate-950">{title}</h2>{description && <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>}</div>
        <button type="button" aria-label="Close dialog" disabled={blockClose} onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 disabled:opacity-30"><X className="h-5 w-5" /></button>
      </header>
      <div className="p-5 sm:p-7">{children}</div>
    </section>
  </div>, document.body);
}
