import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-socket-cloud px-4 text-slate-900">
      <section className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Page not found</h1>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          The page you are looking for does not exist.
        </p>
        <Link className="mt-5 inline-flex rounded-xl bg-socket-900 min-h-11 items-center px-4 py-2 text-sm font-semibold text-white hover:bg-socket-800" to="/">
          Back to console
        </Link>
      </section>
    </main>
  );
}
