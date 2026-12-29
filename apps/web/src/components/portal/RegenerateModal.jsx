import { useState } from "react";
import { ArrowRight, RefreshCcw } from "lucide-react";
import { apiRequest } from "../../lib/api";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import ModalShell from "./ModalShell";
import SecretBox from "./SecretBox";

export default function RegenerateModal({
  type,
  project,
  accessToken,
  onClose,
  onRegenerateSecret,
  onRegenerateKeys,
}) {
  const [created, setCreated] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function proceed() {
    if (loading) return;
    try {
      setError("");
      setLoading(true);
      const path =
        type === "secret"
          ? `/projects/${project.id}/credentials/rotate-secret`
          : `/projects/${project.id}/credentials/rotate-keys`;
      const credentials = await apiRequest(path, {
        method: "POST",
        accessToken,
      });
      if (type === "secret") onRegenerateSecret(project.id, credentials);
      else onRegenerateKeys(project.id, credentials);
      setCreated(credentials);
    } catch (err) {
      setError(err.message || "Could not regenerate credentials");
    } finally {
      setLoading(false);
    }
  }

  if (created) {
    return (
      <ModalShell key="issued" title="Save your new credentials" onClose={onClose} blockClose={!confirmed}>
        <Alert type="warning">
          Save this client secret now. For security, it will not be shown again.
        </Alert>
        <div className="mt-5 space-y-4">
          <SecretBox label="Client ID" value={created.clientId} />
          <SecretBox label="Client secret" value={created.clientSecret} danger />
          <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-1"
            />
            <span className="text-sm leading-6 text-slate-600">
              I have copied and stored this client secret securely.
            </span>
          </label>
          <Button className="w-full" disabled={!confirmed} onClick={onClose}>
            Done <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </ModalShell>
    );
  }

  return (
    <ModalShell title={type === "secret" ? "Replace client secret?" : "Replace all credentials?"} onClose={onClose} blockClose={loading}>
      <Alert type="warning">
        {type === "secret"
          ? "The current secret will stop working immediately. Update your server with the new secret before resuming requests."
          : "The current client ID and secret will stop working immediately. Update every integration with the new credentials."}
      </Alert>
      <div className="mt-6">
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Use this when a key may have been exposed or as part of your regular security process.
        </p>
        {error ? <div className="mt-4"><Alert>{error}</Alert></div> : null}
        <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
          <Button variant="secondary" disabled={loading} onClick={onClose}>Cancel</Button>
          <Button variant="danger" loading={loading} onClick={proceed}>
            {loading ? "Replacing…" : type === "secret" ? "Replace client secret" : "Replace credentials"}
            {!loading && <RefreshCcw aria-hidden="true" className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </ModalShell>
  );
}
