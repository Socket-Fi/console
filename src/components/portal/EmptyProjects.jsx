import { Plus } from "lucide-react";
import Button from "../ui/Button";

export default function EmptyProjects({ onCreate }) {
  return (
    <div className="console-card border-dashed p-10 text-center sm:p-16">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-socket-900">
        <Plus className="h-5 w-5" />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-slate-950">
        Create your first project
      </h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
        Generate a client ID and secret for your React or React Native integration.
      </p>
      <Button className="mt-5" onClick={onCreate}>
        <Plus className="h-4 w-4" /> Create project
      </Button>
    </div>
  );
}
