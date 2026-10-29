export default function BrandMark({ compact = false, inverse = false }) {
  return (
    <div className="flex items-center gap-3" aria-label="SocketFi Console">
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${inverse ? "bg-white" : "bg-white ring-1 ring-slate-200"}`}><img src="/favicon.svg" alt="" className="h-7 w-7" /></span>
      {!compact ? <span><span className={`block text-[17px] font-bold leading-none tracking-[-0.03em] ${inverse ? "text-white" : "text-socket-950"}`}>SocketFi</span><span className={`mt-1 block text-[10px] font-bold uppercase tracking-[0.16em] ${inverse ? "text-white/45" : "text-slate-400"}`}>Developer console</span></span> : null}
    </div>
  );
}
