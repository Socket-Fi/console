export function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

export function maskKey(key) {
  if (!key) return "••••••••";
  return `${key.slice(0, 10)}••••••${key.slice(-6)}`;
}
