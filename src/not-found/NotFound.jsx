import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#f6f8fc] text-slate-900 flex items-center">
      <section className="relative w-full py-16 sm:py-20 lg:py-24">
        {/* subtle background glow */}
        <div className="absolute inset-0">
          <div className="absolute left-[10%] top-[10%] h-64 w-64 rounded-full bg-indigo-200/30 blur-3xl" />
          <div className="absolute right-[10%] bottom-[10%] h-64 w-64 rounded-full bg-sky-200/30 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 text-center">
          {/* 404 label */}
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">
            404
          </p>

          {/* heading */}
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            Page not found
          </h1>

          {/* description */}
          <p className="mt-4 text-base leading-8 text-slate-600 sm:text-lg">
            The page you’re looking for doesn’t exist or may have been moved.
            You can return to the homepage or continue exploring SocketFi.
          </p>

          {/* CTA */}
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-950 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to homepage
            </Link>

            <a
              href="https://app.socket.fi/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-2xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Open App
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
