export default function PageHeader({ eyebrow, title, description, action }) {
  return <header className="flex flex-wrap items-start justify-between gap-5"><div className="min-w-0 max-w-2xl">{eyebrow && <p className="console-label">{eyebrow}</p>}<h1 className="mt-2 break-words text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">{title}</h1>{description && <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>}</div>{action}</header>;
}
