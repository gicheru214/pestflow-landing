import { LegalPageLayout } from "@/components/layout/legal-page-layout";

export default function RefundPolicy() {
  return (
    <LegalPageLayout
      eyebrow="Subscriptions"
      title="PestFlow Refund Policy"
      showCompanyInfo={false}
      description="PestFlow subscription payments are non-refundable, except where required by law."
    >
      <h2 className="text-2xl">No refunds or credits for unused time</h2>
      <p className="mt-3 leading-7 text-slate-700">
        We do not issue partial refunds for unused days in a month or for unused
        months on an annual plan. We do not give account credits for unused time.
      </p>

      <h2 className="mt-10 text-2xl">Access after cancellation</h2>
      <p className="mt-3 leading-7 text-slate-700">
        If you cancel, you can keep using PestFlow through the end of the billing
        period you’ve already paid for.
      </p>

      <h2 className="mt-10 text-2xl">Billing questions</h2>
      <p className="mt-3 leading-7 text-slate-700">
        If you think you were charged in error, email{" "}
        <a className="text-emerald-700 underline underline-offset-4" href="mailto:support@pestflow.org">
          support@pestflow.org
        </a>.
      </p>
    </LegalPageLayout>
  );
}
