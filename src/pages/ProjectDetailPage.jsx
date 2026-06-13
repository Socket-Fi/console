import { useEffect, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Code2,
  Eye,
  EyeOff,
  RefreshCcw,
  Smartphone,
  Trash2,
} from "lucide-react";
import { apiRequest } from "../lib/api";
import { maskKey } from "../lib/utils";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import CopyButton from "../components/ui/CopyButton";
import Field from "../components/ui/Field";
import TextArea from "../components/ui/TextArea";
import AppTypeOption from "../components/portal/AppTypeOption";
import RegenerateModal from "../components/portal/RegenerateModal";

export default function ProjectDetailPage() {
  const navigate = useNavigate();
  const { projectId } = useParams();
  const {
    accessToken,
    projects,
    loading,
    updateProject,
    archiveProject,
    regenerateSecret,
    regenerateKeys,
  } = useOutletContext();

  const project = projects.find(
    (item) => String(item.id) === String(projectId)
  );

  const [draft, setDraft] = useState(project || {});
  const [showClientId, setShowClientId] = useState(false);
  const [showPaymaster, setShowPaymaster] = useState(false);
  const [regenerate, setRegenerate] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const paymasterAddress =
    typeof project?.paymaster === "string"
      ? project.paymaster
      : project?.paymaster?.address ||
        project?.paymaster?.walletAddress ||
        project?.paymaster?.publicKey ||
        project?.paymaster?.accountId ||
        project?.paymasterAddress ||
        project?.paymasterAccountId ||
        project?.paymasterWalletAddress ||
        "";

  useEffect(() => {
    if (project) setDraft(project);
  }, [project]);

  useEffect(() => {
    if (!loading && !project) {
      navigate("/", { replace: true });
    }
  }, [loading, project, navigate]);

  async function save() {
    try {
      setError("");
      setSuccess("");
      setSaving(true);

      const data = await apiRequest(`/projects/${project.id}`, {
        method: "PATCH",
        accessToken,
        body: {
          name: draft.name,
          identifier: draft.identifier,
          appType: draft.appType,
          domains: draft.domains,
          description: draft.description,
        },
      });

      updateProject(data.project);
      setSuccess("Project settings saved.");
      navigate("/");
    } catch (err) {
      setError(err.message || "Could not save project");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl bg-white p-6 text-sm text-slate-500 shadow-sm">
        Loading project...
      </div>
    );
  }

  if (!project) return null;

  return (
    <div>
      <button
        onClick={() => navigate("/")}
        className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-950"
      >
        <ArrowLeft className="h-4 w-4" /> Back to projects
      </button>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#2f5be8]">
              {project.status || "Live"} project
            </span>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950">
              {project.name}
            </h2>
            <p className="mt-2 text-sm text-slate-500">{project.identifier}</p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="secondary" onClick={() => setRegenerate("secret")}>
              <RefreshCcw className="h-4 w-4" /> Regenerate secret
            </Button>

            <Button variant="danger" onClick={() => setRegenerate("keys")}>
              <RefreshCcw className="h-4 w-4" /> Regenerate keys
            </Button>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_390px]">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-950">
            Project settings
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Update basic project configuration.
          </p>

          <div className="mt-6 space-y-5">
            {error ? <Alert>{error}</Alert> : null}
            {success ? <Alert type="success">{success}</Alert> : null}

            <Field
              label="Project name"
              value={draft.name || ""}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />

            <Field
              label="Project identifier"
              value={draft.identifier || ""}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  identifier: e.target.value.toLowerCase().replace(/\s+/g, "-"),
                })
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
                  selected={draft.appType === "react"}
                  icon={Code2}
                  title="React app"
                  description="Web app using SocketFi React SDK."
                  onClick={(value) => setDraft({ ...draft, appType: value })}
                />

                <AppTypeOption
                  value="react-native"
                  selected={draft.appType === "react-native"}
                  icon={Smartphone}
                  title="React Native"
                  description="Mobile app using SocketFi React Native SDK."
                  onClick={(value) => setDraft({ ...draft, appType: value })}
                />
              </div>
            </div>

            <Field
              label="Allowed domains"
              hint="Comma separated"
              placeholder="https://app.example.com, http://localhost:3000"
              value={draft.domains || ""}
              onChange={(e) => setDraft({ ...draft, domains: e.target.value })}
            />

            <TextArea
              label="Description"
              hint="Optional"
              value={draft.description || ""}
              onChange={(e) =>
                setDraft({ ...draft, description: e.target.value })
              }
            />

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button disabled={saving} onClick={save}>
                {saving ? "Saving..." : "Save changes"}{" "}
                <Check className="h-4 w-4" />
              </Button>

              <Button
                variant="danger"
                onClick={() => archiveProject(project.id)}
              >
                <Trash2 className="h-4 w-4" /> Archive project
              </Button>
            </div>
          </div>
        </section>

        <section className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-950">
              Client credentials
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Use these credentials to integrate SocketFi.
            </p>

            <div className="mt-5 space-y-4">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Client ID
                </p>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <code className="truncate text-sm font-semibold text-slate-900">
                    {showClientId
                      ? project.clientId
                      : maskKey(project.clientId)}
                  </code>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      onClick={() => setShowClientId(!showClientId)}
                      className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500"
                    >
                      {showClientId ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>

                    <CopyButton value={project.clientId} />
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Client secret
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  ••••••••••••••••••••{project.secretLast4 || "----"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Hidden after creation. Regenerate to create a new one.
                </p>
              </div>

              {paymasterAddress ? (
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
                    Paymaster
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <code className="truncate text-sm font-semibold text-slate-900">
                      {showPaymaster
                        ? paymasterAddress
                        : maskKey(paymasterAddress)}
                    </code>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        onClick={() => setShowPaymaster(!showPaymaster)}
                        className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500"
                      >
                        {showPaymaster ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>

                      <CopyButton value={paymasterAddress} />
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Sponsors transactions for this project.
                  </p>
                </div>
              ) : null}
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <h3 className="text-lg font-semibold text-amber-950">
              Key rotation
            </h3>
            <p className="mt-2 text-sm leading-6 text-amber-800">
              Regenerating credentials revokes the old values. Update your
              backend immediately after rotation.
            </p>
          </div>
        </section>
      </div>

      {regenerate ? (
        <RegenerateModal
          type={regenerate}
          project={project}
          accessToken={accessToken}
          onClose={() => setRegenerate(null)}
          onRegenerateSecret={regenerateSecret}
          onRegenerateKeys={regenerateKeys}
        />
      ) : null}
    </div>
  );
}
