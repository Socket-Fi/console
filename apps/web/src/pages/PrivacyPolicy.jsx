import { Link } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
export default function LegalPage() {
  return <main className="min-h-screen bg-socket-cloud px-5 py-12"><section className="console-card mx-auto max-w-2xl p-6 sm:p-10"><Link to="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-slate-500"><ArrowLeft className="h-4 w-4" />Back to console</Link><h1 className="mt-6 text-3xl font-semibold tracking-tight">Privacy policy</h1><p className="mt-4 text-sm leading-6 text-slate-600">Read SocketFi’s privacy policy on our website.</p><a href="https://socket.fi/privacy-policy" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-socket-900 px-4 py-2 text-sm font-semibold text-white">Read privacy policy<ExternalLink className="h-4 w-4" /></a><p className="mt-8 text-sm text-slate-500">Questions? <a className="text-socket-900 underline" href="mailto:info@socket.fi">Contact SocketFi</a>.</p></section></main>;
}
