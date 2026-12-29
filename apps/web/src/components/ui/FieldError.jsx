import { AlertCircle } from "lucide-react";

export default function FieldError({ id, children }) {
  if (!children) return null;
  return <p id={id} role="alert" className="mt-2 flex items-start gap-2 text-xs leading-5 text-rose-700">
    <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
    <span>{children}</span>
  </p>;
}
