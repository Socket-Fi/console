import { env } from "../config/env.js";
import { ApiError } from "../utils/errors.js";

export const managedProvisioningAvailable = () => !env.LOCAL_SANDBOX && env.PAYMASTER_PROVISIONING_ENABLED;
export async function provisionManagedPaymaster(projectId: string, clientId: string) {
  if (!managedProvisioningAvailable()) throw new ApiError(503, "managed_setup_disabled", "Managed account setup is not available in this environment.");
  if (!env.SOCKETFI_PROJECT_CONTROL_PLANE_KEY) throw new ApiError(503, "managed_setup_unconfigured", "Managed account setup is not configured. Please contact support.");
  const unavailable = () => new ApiError(503, "managed_setup_unavailable", "Your managed account could not be prepared. Please try again; your credentials will stay unchanged.");
  try {
    const url = new URL("/api/internal/paymasters/ensure", env.SOCKETFI_PAYMASTER_API_URL);
    if (url.protocol !== "https:" || url.username || url.password) throw unavailable();
    const response = await fetch(url, { method: "POST", redirect: "error", signal: AbortSignal.timeout(8000),
      headers: { "Content-Type": "application/json", "x-socketfi-control-plane-key": env.SOCKETFI_PROJECT_CONTROL_PLANE_KEY },
      body: JSON.stringify({ projectId, clientId }) });
    const value = await response.json();
    const p = value?.paymaster;
    if (!response.ok || value?.success !== true || p?.projectId !== projectId || p?.clientId !== clientId ||
        p?.status !== "active" || typeof p?.publicKey !== "string" || !/^G[A-Z2-7]{55}$/.test(p.publicKey)) throw unavailable();
    return p.publicKey as string;
  } catch { throw unavailable(); }
}
