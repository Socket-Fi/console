import { useState } from "react";
import {
  ArrowRight,
  Code2,
  KeyRound,
  Smartphone,
  WalletCards,
} from "lucide-react";
import { apiRequest } from "../../lib/api";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import Field from "../ui/Field";
import AppTypeOption from "./AppTypeOption";
import ModalShell from "./ModalShell";
import SecretBox from "./SecretBox";

export default function CreateProjectModal({
  onClose,
  onCreate,
  remaining,
  accessToken,
}) {
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [domains, setDomains] = useState("");
  const [appType, setAppType] = useState("react");
  const [created, setCreated] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function create() {
    try {
      setError("");
      setLoading(true);

      const data = await apiRequest("/projects", {
        method: "POST",
        accessToken,
        body: { name, identifier, domains, appType, description: "" },
      });

      console.log("the data are", data);

      setCreated({
        project: data.project,
        clientSecret: data.clientSecret,
        paymaster: data?.paymaster,
      });

      onCreate(data.project);
    } catch (err) {
      setError(err.message || "Could not create project");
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
          <SecretBox label="Client ID" value={created.project.clientId} />
          <SecretBox
            label="Client secret"
            value={created.clientSecret}
            danger
          />

          {created?.paymaster ? (
            <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#2f5be8] shadow-sm">
                  <WalletCards className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Project paymaster
                  </p>
                  <p className="text-xs text-slate-500">
                    This paymaster sponsors transactions for this project.
                  </p>
                </div>
              </div>

              <SecretBox label="Paymaster address" value={created?.paymaster} />
            </div>
          ) : null}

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
            Open project dashboard <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </ModalShell>
    );
  }

  return (
    <ModalShell onClose={onClose}>
      <div>
        <p className="text-sm font-semibold text-[#2f5be8]">New project</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
          Create a SocketFi project
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          You can create {remaining} more project{remaining === 1 ? "" : "s"} on
          this plan.
        </p>
      </div>

      <div className="mt-6 space-y-5">
        {error ? <Alert>{error}</Alert> : null}

        <Field
          label="Project name"
          placeholder="Contribute App"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <Field
          label="Project identifier"
          hint="Lowercase, unique"
          placeholder="contribute-app"
          value={identifier}
          onChange={(e) =>
            setIdentifier(e.target.value.toLowerCase().replace(/\s+/g, "-"))
          }
        />

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-slate-800">
              App type
            </span>
            <span className="text-xs text-slate-400">Required</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <AppTypeOption
              value="react"
              selected={appType === "react"}
              icon={Code2}
              title="React app"
              description="Web app using SocketFi React SDK."
              onClick={setAppType}
            />

            <AppTypeOption
              value="react-native"
              selected={appType === "react-native"}
              icon={Smartphone}
              title="React Native"
              description="Mobile app using SocketFi React Native SDK."
              onClick={setAppType}
            />
          </div>
        </div>

        <Field
          label="Allowed domains"
          hint="Optional"
          placeholder="https://contribute.fi, http://localhost:3000"
          value={domains}
          onChange={(e) => setDomains(e.target.value)}
        />

        <Button
          className="w-full"
          disabled={!name || !identifier || !appType || loading}
          onClick={create}
        >
          {loading
            ? "Generating credentials..."
            : "Generate client credentials"}
          <KeyRound className="h-4 w-4" />
        </Button>
      </div>
    </ModalShell>
  );
}
