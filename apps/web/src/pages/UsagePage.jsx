import { useEffect, useRef, useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { Activity, Wallet, Coins, ArrowUpRight, RefreshCw, Loader2 } from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Select from "../components/ui/Select";
import Button from "../components/ui/Button";
import { apiRequest } from "../lib/api";

const format = value => new Intl.NumberFormat().format(value);
const metrics = [
  ["setupRequests", "Wallet setup requests", "Distinct setup operations", Activity],
  ["readyWallets", "Wallets ready", "Setup and recovery activation complete", Wallet],
  ["sponsoredRequests", "Sponsorship requests", "Prepared for submission; not confirmed payments", ArrowUpRight],
];
export default function UsagePage() {
  const { projects, accessToken, loading, error: projectError, reloadProjects } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const selected = params.get("project");
  const project = projects.find(item => item.id === selected) || (!selected ? projects[0] : null);
  const networks = project?.networks || ["TESTNET"];
  const network = networks.includes(params.get("network")) ? params.get("network") : networks[0];
  const days = ["7", "30", "90"].includes(params.get("days")) ? params.get("days") : "30";
  const [data, setData] = useState(null), [error, setError] = useState("");
  const [busy, setBusy] = useState(false), [attempt, setAttempt] = useState(0);
  const [metric, setMetric] = useState("setupRequests");
  const id = project?.id;
  useEffect(() => {
    const controller = new AbortController();
    setData(null); setError("");
    if (!id || !network) return;
    setBusy(true);
    apiRequest(`/projects/${encodeURIComponent(id)}/analytics?network=${network}&days=${days}`, { accessToken, signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setData(result); })
      .catch(err => { if (!controller.signal.aborted) setError(err.status === 404 ? "Analytics is not available for this project yet." : err.message); })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [id, network, days, accessToken, attempt]);
  function change(key, value) { const next = new URLSearchParams(params); next.set(key, value); if (key === "project") next.delete("network"); setParams(next); }
  const current = data?.projectId === id && data?.network === network && data?.days === Number(days) ? data : null;
  return <div className="mx-auto max-w-6xl">
    <PageHeader eyebrow="Insights" title="Analytics" description="Wallet activity and sponsorship across your projects." />
    {loading ? <div role="status" className="console-card mt-8 p-8 text-sm text-slate-500">Loading projects…</div> : projectError ? <div className="console-card mt-8 p-6"><p role="alert" className="text-sm">{projectError}</p><Button className="mt-4" onClick={reloadProjects}>Try again</Button></div> : !projects.length ? <div className="console-card mt-8 p-8"><h2 className="font-semibold">Your activity starts with a project</h2><p className="mt-2 text-sm text-slate-500">Create a project to view its wallet and sponsorship activity.</p><Link className="mt-5 inline-flex min-h-11 items-center text-sm font-semibold text-socket-900" to="/">View projects</Link></div> : <>
      <div className="mt-8 grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_150px_160px_auto]">
        <Select label="Project" showLabel value={id || ""} onChange={value => change("project", value)} options={projects.map(item => ({ value: item.id, label: item.name }))} />
        <Select label="Network" showLabel value={network} onChange={value => change("network", value)} options={networks.map(value => ({ value, label: value === "PUBLIC" ? "Production" : "Testnet" }))} />
        <Select label="Date range" showLabel value={days} onChange={value => change("days", value)} options={[7, 30, 90].map(value => ({ value: String(value), label: `Last ${value} days` }))} />
        <Button variant="secondary" disabled={busy || !id} onClick={() => setAttempt(value => value + 1)}><RefreshCw aria-hidden="true" className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} />Refresh</Button>
      </div>
      {!project ? <p className="mt-8 text-sm text-slate-600">This project is unavailable. Select another project.</p> : busy ? <div role="status" className="console-card mt-6 flex min-h-64 items-center justify-center gap-3 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Loading activity…</div> : error ? <section className="console-card mt-6 p-8"><h2 className="font-semibold">Activity could not be loaded</h2><p role="alert" className="mt-2 text-sm text-slate-500">{error}</p><Button variant="secondary" className="mt-5" onClick={() => setAttempt(value => value + 1)}>Try again</Button></section> : current && <>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(([key, label, detail, Icon]) => <section key={key} className="console-card p-5"><div className="flex items-center justify-between gap-2"><h2 className="text-xs font-semibold text-slate-600">{label}</h2><Icon aria-hidden="true" className="h-4 w-4 text-slate-400" /></div><p className="mt-4 text-3xl font-semibold tabular-nums tracking-tight">{format(current.totals[key])}</p><p className="mt-2 text-xs leading-5 text-slate-500">{detail}</p></section>)}<section className="console-card p-5"><div className="flex items-center justify-between"><h2 className="text-xs font-semibold text-slate-600">Network fees</h2><Coins aria-hidden="true" className="h-4 w-4 text-slate-400" /></div><p aria-label="Not available" className="mt-4 text-3xl text-slate-400">—</p><p className="mt-2 text-xs leading-5 text-slate-500">Settled fee totals are not reported yet.</p></section></div>
        <section className="console-card mt-5 p-5 sm:p-7"><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="font-semibold">Daily activity</h2><p className="mt-1 text-xs text-slate-500">Custom-domain wallets · UTC</p></div><Select label="Chart metric" value={metric} onChange={setMetric} className="w-full sm:w-60" options={metrics.map(([value, label]) => ({ value, label }))} /></div><ActivityChart series={current.series} metric={metric} label={metrics.find(row => row[0] === metric)[1]} /><details className="mt-5 border-t border-slate-100 pt-4"><summary className="cursor-pointer text-xs font-semibold text-slate-600">View daily data</summary><div className="mt-4 overflow-x-auto"><table className="w-full text-left text-xs"><caption className="sr-only">Daily project activity in UTC</caption><thead><tr>{["Date", "Setup", "Ready", "Sponsored"].map(label => <th scope="col" className="px-2 py-3 font-semibold text-slate-500" key={label}>{label}</th>)}</tr></thead><tbody>{current.series.map(day => <tr className="border-t border-slate-100" key={day.date}><th scope="row" className="whitespace-nowrap px-2 py-2 font-normal">{day.date}</th>{metrics.map(([key]) => <td key={key} className="px-2 py-2 tabular-nums">{format(day[key])}</td>)}</tr>)}</tbody></table></div></details></section>
        <p className="mt-4 text-xs leading-5 text-slate-500">Counts use the date each request began; wallet readiness reflects its latest status. Hosted sign-in activity and total API requests are not included. Updated {new Date(current.asOf).toLocaleTimeString()}.</p>
      </>}
    </>}
  </div>;
}
function ActivityChart({ series, metric, label }) {
  const chart = useRef(null);
  const [width, setWidth] = useState(800);
  useEffect(() => {
    const resize = () => setWidth(Math.max(220, Math.round(chart.current.getBoundingClientRect().width)));
    const observer = new ResizeObserver(resize); observer.observe(chart.current); resize();
    return () => observer.disconnect();
  }, []);
  const max = Math.max(2, Math.ceil(Math.max(...series.map(day => day[metric])) / 2) * 2);
  const total = series.reduce((sum, day) => sum + day[metric], 0);
  const points = series.map((day, index) => `${48 + index * (width - 60) / Math.max(1, series.length - 1)},${200 - day[metric] / max * 160}`).join(" ");
  return <div ref={chart} className="mt-7">
    <svg role="img" aria-label={`${label}: ${total} across ${series.length} days. Daily values are available in the table below.`} viewBox={`0 0 ${width} 240`} className="w-full overflow-visible">
      {[0, 1, 2].map(index => <g key={index}><line x1="48" x2={width - 12} y1={40 + index * 80} y2={40 + index * 80} stroke="#e2e8f0" strokeDasharray="4 5" /><text x="36" y={44 + index * 80} textAnchor="end" fill="#64748b" fontSize="12">{format(Math.ceil(max * (1 - index / 2)))}</text></g>)}
      <polyline points={points} fill="none" stroke="#4338ca" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      <text x="48" y="230" fill="#64748b" fontSize="12">{series[0]?.date}</text><text x={width - 12} y="230" textAnchor="end" fill="#64748b" fontSize="12">{series.at(-1)?.date}</text>
    </svg>{!total && <p className="mt-2 text-center text-sm text-slate-500">No recorded activity in this period.</p>}
  </div>;
}
