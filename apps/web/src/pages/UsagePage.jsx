import { Link } from "react-router-dom";
import { BarChart3, ArrowUpRight } from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
export default function UsagePage() {
  return <div className="mx-auto max-w-5xl"><PageHeader eyebrow="Insights" title="Usage" description="Understand how your applications use SocketFi." />
    <section className="console-card mt-8 px-6 py-16 text-center sm:py-20"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-socket-900"><BarChart3 className="h-6 w-6" /></span><h2 className="mt-6 text-xl font-semibold tracking-tight">Analytics is not available yet</h2><p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">Request activity and usage reports will appear here once analytics is available for your workspace. Your projects and settings remain accessible.</p><Link to="/" className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-socket-900">View projects<ArrowUpRight className="h-4 w-4" /></Link></section>
  </div>;
}
