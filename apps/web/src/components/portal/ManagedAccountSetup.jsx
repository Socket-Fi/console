import { useEffect, useRef, useState } from "react";
import { apiRequest } from "../../lib/api";
import Button from "../ui/Button";
import ActionNotification from "../ui/ActionNotification";
import useActionFeedback from "../../lib/useActionFeedback";

export default function ManagedAccountSetup({ project, accessToken, onReady }) {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const { notification, setError, dismiss } = useActionFeedback();
  const callback = useRef(onReady);
  callback.current = onReady;
  const id = project?.id, ready = !!project?.paymaster;
  const enabled = project?.managedProvisioningAvailable === true;
  useEffect(() => {
    if (!id || ready || !enabled) return;
    const controller = new AbortController();
    setError(""); setFailed(false);
    apiRequest(`/projects/${encodeURIComponent(id)}/paymaster`, { method: "POST", accessToken, body: {}, signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) callback.current(result.project); })
      .catch(e => { if (!controller.signal.aborted) { setFailed(true); setError({ title: "Managed account setup paused", message: e.message }); } });
    return () => controller.abort();
  }, [id, ready, enabled, accessToken, attempt, setError]);
  if (ready) return null;
  return <div className="mt-3 text-sm leading-6 text-slate-600" role="status">
    <ActionNotification notification={notification} onDismiss={dismiss} />
    <p>{!enabled ? "Managed account setup is unavailable in this environment." : failed ? "Setup is incomplete. Retry when you’re ready." : "Preparing your managed account…"}</p>
    {enabled && failed && <Button className="mt-3" variant="secondary" onClick={() => setAttempt(value => value + 1)}>Retry setup</Button>}
  </div>;
}
