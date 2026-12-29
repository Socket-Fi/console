import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "../../lib/utils";

export default function Select({ label, value, options, onChange, disabled = false, showLabel = false, className }) {
  const id = useId();
  const root = useRef(null), trigger = useRef(null), search = useRef({ value: "", time: 0 });
  const [open, setOpen] = useState(false), [active, setActive] = useState(-1);
  const [placement, setPlacement] = useState({ above: false, height: 280 });
  const selected = options.find(option => option.value === value);
  useEffect(() => {
    if (!open) return;
    const closeOutside = event => { if (!root.current?.contains(event.target)) setOpen(false); };
    const closeLayout = () => setOpen(false);
    document.addEventListener("pointerdown", closeOutside);
    window.addEventListener("resize", closeLayout);
    return () => { document.removeEventListener("pointerdown", closeOutside); window.removeEventListener("resize", closeLayout); };
  }, [open]);
  useEffect(() => {
    if (open && active >= 0) document.getElementById(`${id}-option-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, id]);
  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);
  function expand() {
    if (disabled || !options.length) return;
    const rect = trigger.current.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - 16, above = rect.top - 16;
    const upward = below < 180 && above > below;
    setPlacement({ above: upward, height: Math.max(88, Math.min(280, upward ? above : below)) });
    const index = options.findIndex(option => option.value === value && !option.disabled);
    setActive(index >= 0 ? index : options.findIndex(option => !option.disabled));
    search.current = { value: "", time: 0 };
    setOpen(true);
  }
  function choose(index) {
    const option = options[index];
    if (!option || option.disabled) return;
    onChange(option.value); setOpen(false); trigger.current?.focus();
  }
  function move(direction) {
    for (let step = 1; step <= options.length; step++) {
      const index = (active + direction * step + options.length) % options.length;
      if (!options[index].disabled) { setActive(index); return; }
    }
  }
  function keydown(event) {
    if (disabled) return;
    if (event.key === "Tab") { setOpen(false); return; }
    if (event.key === "Escape") { if (open) { event.preventDefault(); event.stopPropagation(); setOpen(false); } return; }
    if (["ArrowDown", "ArrowUp", "Home", "End", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      if (!open) {
        expand();
        if (event.key === "Home") setActive(options.findIndex(option => !option.disabled));
        if (event.key === "End") setActive(options.map(option => !option.disabled).lastIndexOf(true));
        return;
      }
      if (event.key === "Enter" || event.key === " ") choose(active);
      else if (event.key === "Home") setActive(options.findIndex(option => !option.disabled));
      else if (event.key === "End") setActive(options.map(option => !option.disabled).lastIndexOf(true));
      else move(event.key === "ArrowDown" ? 1 : -1);
      return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      if (!open) expand();
      const now = Date.now();
      const query = (now - search.current.time < 700 ? search.current.value : "") + event.key.toLowerCase();
      search.current = { value: query, time: now };
      const index = options.findIndex(option => !option.disabled && option.label.toLowerCase().startsWith(query));
      if (index >= 0) setActive(index);
    }
  }
  return <div ref={root} className={cn("relative min-w-0", className)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    {showLabel && <span id={`${id}-label`} className="mb-2 block text-xs font-semibold text-slate-600">{label}</span>}
    <button ref={trigger} type="button" role="combobox" aria-label={label} aria-expanded={open} aria-haspopup="listbox"
      aria-controls={open ? `${id}-list` : undefined} aria-activedescendant={open && active >= 0 ? `${id}-option-${active}` : undefined}
      disabled={disabled || !options.length} onKeyDown={keydown} onClick={() => open ? setOpen(false) : expand()}
      className={cn("flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border bg-white px-3.5 py-2.5 text-left text-sm font-medium text-slate-800 shadow-sm transition outline-none focus-visible:ring-4 focus-visible:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-50",
        open ? "border-indigo-300 ring-4 ring-indigo-50" : "border-slate-200 hover:border-slate-300")}>
      <span className="truncate">{selected?.label || "Choose an option"}</span>
      <ChevronDown aria-hidden="true" className={cn("h-4 w-4 shrink-0 text-slate-400 transition", open && "rotate-180")} />
    </button>
    {open && <div id={`${id}-list`} role="listbox" aria-label={label} style={{ maxHeight: placement.height }}
      className={cn("absolute inset-x-0 z-50 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10", placement.above ? "bottom-full mb-2" : "top-full mt-2")}>
      {options.map((option, index) => <div key={option.value} id={`${id}-option-${index}`} role="option" aria-selected={option.value === value}
        aria-disabled={option.disabled || undefined} onMouseDown={event => event.preventDefault()} onPointerMove={() => { if (!option.disabled) setActive(index); }} onClick={() => choose(index)}
        className={cn("flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm",
          option.disabled ? "cursor-not-allowed text-slate-300" : active === index ? "bg-indigo-50 text-socket-900" : "text-slate-700", option.value === value && "font-semibold")}>
        <span className="min-w-0 break-words">{option.label}</span>{option.value === value && <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-socket-800" />}
      </div>)}
    </div>}
  </div>;
}
