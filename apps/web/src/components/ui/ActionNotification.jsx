import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, AlertCircle, Info, X } from "lucide-react";

export default function ActionNotification({ notification, onDismiss }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => { setPaused(document.hidden); }, [notification?.id]);
  useEffect(() => {
    if (!notification || notification.type === "error" || paused || document.hidden) return;
    const timer = setTimeout(onDismiss, 6500);
    return () => clearTimeout(timer);
  }, [notification, paused, onDismiss]);
  useEffect(() => {
    const visibility = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, []);
  if (!notification) return null;
  const error = notification.type === "error";
  const info = notification.tone === "info";
  const Icon = error ? AlertCircle : info ? Info : Check;
  return createPortal(<div className="pointer-events-none fixed inset-x-3 top-[max(1rem,env(safe-area-inset-top))] z-[90] sm:inset-x-auto sm:right-6 sm:top-6 sm:w-[25rem]">
    <section key={notification.id} aria-label="Notification" role={error ? "alert" : "status"} aria-atomic="true"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}
      onKeyDown={event => { if (event.key === "Escape") { event.stopPropagation(); onDismiss(); } }}
      className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_12px_40px_-12px_rgba(15,23,42,0.28)]">
      <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full ${error ? "bg-rose-50 text-rose-600" : info ? "bg-indigo-50 text-indigo-700" : "bg-emerald-50 text-emerald-700"}`}><Icon aria-hidden="true" className="h-[18px] w-[18px]" /></span>
      <div className="min-w-0 flex-1 py-0.5"><p className="text-sm font-semibold text-slate-950">{notification.title}</p><p className="mt-1 break-words text-sm leading-6 text-slate-600">{notification.message}</p></div>
      <button type="button" aria-label="Dismiss notification" onClick={onDismiss} className="-mr-1 -mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-xl text-slate-400 hover:bg-slate-50 hover:text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-socket-800"><X aria-hidden="true" className="h-4 w-4" /></button>
    </section>
  </div>, document.body);
}
