import { X } from "lucide-react";

export default function ModalShell({ children, onClose, blockClose = false }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 px-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_30px_100px_rgba(15,23,42,0.3)]">
        <div className="flex justify-end">
          <button
            disabled={blockClose}
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 disabled:opacity-30"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
