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
      <ModalShell onClose={onClose} blockClose={!confirmed}>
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
    <ModalShell onClose={onClose}>
      <Alert type="error">
        {type === "secret"
          ? "Regenerating this client secret will replace the previous secret. Any backend using the old secret will stop working."
          : "Regenerating keys will create a new client ID and client secret. The previous client ID and secret will be revoked."}
      </Alert>
      <div className="mt-6">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-950">
          {type === "secret" ? "Regenerate client secret?" : "Regenerate client keys?"}
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Use this when a key may have been exposed or as part of your regular security process.
        </p>
        {error ? <div className="mt-4"><Alert>{error}</Alert></div> : null}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button variant="danger" className="flex-1" disabled={loading} onClick={proceed}>
            {loading ? "Regenerating..." : "Yes, regenerate"} <RefreshCcw className="h-4 w-4" />
          </Button>
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </ModalShell>
  );
}
