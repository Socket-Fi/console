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

  async function saveProfile() {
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
    <div className="min-h-screen bg-[#f4f6fb] px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-2xl">
        <button
          onClick={onBack}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold text-[#2f5be8]">Account setup</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
            Tell us about your workspace
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Setting up profile for <strong>{signupDraft?.email}</strong>
          </p>

          <div className="mt-6 space-y-5">
            {error ? <Alert>{error}</Alert> : null}
            <Field
              label="Full name"
              placeholder="Shola SocketFi"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Field
              label="Company or team name"
              placeholder="SocketFi Labs"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
            <TextArea
              label="What are you building?"
              hint="Optional"
              placeholder="A short description of your app, team, or integration."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <Button className="w-full" disabled={!name || !company || loading} onClick={saveProfile}>
              {loading ? "Saving..." : "Complete setup"} <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
