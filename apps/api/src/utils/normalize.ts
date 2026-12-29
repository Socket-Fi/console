import { badRequest } from "./errors.js";

export function normalizeIdentifier(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64).replace(/-+$/g, "") || "project";
}

export function parseDomains(value?: string | string[]) {
  if (!value) return [];
  const rawDomains = Array.isArray(value) ? value : value.split(",");

  const domains = rawDomains
    .map((domain) => domain.trim())
    .filter(Boolean)
    .map((domain) => {
      try {
        const url = new URL(domain);
        return url.origin;
      } catch {
        throw badRequest("Allowed domains must be valid origins", { domain });
      }
    });

  return Array.from(new Set(domains));
}
