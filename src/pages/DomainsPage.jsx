import { Globe } from "lucide-react";
import PlaceholderPage from "../components/portal/PlaceholderPage";

export default function DomainsPage() {
  return (
    <PlaceholderPage
      title="Domains"
      description="Manage global domain verification, redirect URLs, app origins, and environment-specific whitelists."
      icon={Globe}
    />
  );
}
