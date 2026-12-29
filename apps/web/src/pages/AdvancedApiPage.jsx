import { ServerCog } from "lucide-react";
import PlaceholderPage from "../components/portal/PlaceholderPage";

export default function AdvancedApiPage() {
  return (
    <PlaceholderPage
      title="Advanced API"
      description="Advanced API configuration, rate limits, webhooks, and server-side controls can be managed here."
      icon={ServerCog}
    />
  );
}
