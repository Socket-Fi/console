import PageHeader from "../components/ui/PageHeader";
export default function BillingPage() {
  return <div className="mx-auto max-w-5xl"><PageHeader eyebrow="Account" title="Billing" description="Your billing information will appear here." /><section className="console-card mt-8 p-6 sm:p-8"><h2 className="text-base font-semibold">Billing is coming soon</h2><p className="mt-2 text-sm leading-6 text-slate-500">Plans, invoices and payment details will be available here when billing launches.</p></section></div>;
}
