import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { apiRequest } from "../lib/api";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import TextArea from "../components/ui/TextArea";

export default function ProfileSetup({ signupDraft, accessToken, onComplete, onBack }) {
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function saveProfile(event) {
    event.preventDefault(); if (loading) return;
    try {
      setError("");
      setLoading(true);
      await apiRequest("/auth/register", {
        method: "POST",
        accessToken,
        body: { fullName: name, companyName: company, description },
      });
      onComplete({ name, company, description });
    } catch (err) {
      setError(err.message || "Profile setup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-socket-cloud px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-2xl">
        <Button variant="ghost"
          onClick={onBack} disabled={loading}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>

        <div className="console-card p-6 sm:p-8">
          <p className="text-sm font-semibold text-socket-900">Account setup</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
            Tell us about your workspace
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Signed in as <strong className="break-all">{signupDraft?.email}</strong>
          </p>

          <form onSubmit={saveProfile} className="mt-6 space-y-5">
            {error ? <Alert>{error}</Alert> : null}
            <Field
              label="Full name"
              placeholder="Your name" required maxLength={120} autoComplete="name" disabled={loading}
              value={name}
              onChange={(e) => { setName(e.target.value); setError(""); }}
            />
            <Field
              label="Company or team name"
              placeholder="Your company or team" required maxLength={120} autoComplete="organization" disabled={loading}
              value={company}
              onChange={(e) => { setCompany(e.target.value); setError(""); }}
            />
            <TextArea
              label="What are you building?"
              hint="Optional"
              placeholder="A short description of your app, team, or integration."
              value={description}
              disabled={loading} maxLength={1000}
              onChange={(e) => { setDescription(e.target.value); setError(""); }}
            />
            <Button type="submit" className="w-full" loading={loading} disabled={!name.trim() || !company.trim()}>
              {loading ? "Saving..." : "Complete setup"} <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
