export function splitOrigins(value) {
  return [...new Set(String(value || "").split(/[,\n]/).map(item => item.trim()).filter(Boolean))];
}
// Suggestions only. The server validates the submitted policy independently.
export function compatibleOrigins(value, rpId) {
  const domain = String(rpId || "").trim().toLowerCase();
  if (!domain.includes(".") || domain.includes("..")) return [];
  return splitOrigins(value).filter(origin => {
    try {
      const url = new URL(origin);
      return url.protocol === "https:" && url.origin === origin && !url.username && !url.password &&
        (url.hostname === domain || url.hostname.endsWith(`.${domain}`));
    } catch { return false; }
  });
}
