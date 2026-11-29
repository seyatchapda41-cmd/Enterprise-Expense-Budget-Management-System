import Link from "next/link";
import { notFound } from "next/navigation";
import { DecisionForm } from "@/components/decision-form";
import { adminDb } from "@/lib/admin-db";
import type { ClaimStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminClaimPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const admin = await adminDb();
  const { data: claim } = await admin
    .from("claims")
    .select("id, amount, status, expense_date, description, budget_warning, decision_note, receipt_path, profiles(full_name), expense_categories(name)")
    .eq("id", id)
    .maybeSingle();
  if (!claim) notFound();

  const person = claim.profiles as { full_name: string } | { full_name: string }[] | null;
  const category = claim.expense_categories as { name: string } | { name: string }[] | null;
  const name = Array.isArray(person) ? person[0]?.full_name : person?.full_name;
  const categoryName = Array.isArray(category) ? category[0]?.name : category?.name;

  return (
    <section className="max-w-lg">
      <p className="text-sm text-slate-500"><Link href="/admin/claims">Claims</Link></p>
      <h1 className="mt-2 text-2xl font-semibold">{categoryName || "Claim"}</h1>
      <p className="mt-2 text-sm text-slate-600">{name}</p>
      <p className="mt-2 text-sm uppercase text-slate-500">{claim.status}</p>
      {claim.budget_warning ? <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm">{claim.budget_warning}</p> : null}
      {claim.decision_note ? <p className="mt-3 text-sm">Note: {claim.decision_note}</p> : null}
      <dl className="mt-6 space-y-2 text-sm">
        <div>Date: {claim.expense_date}</div>
        <div>Amount: {Number(claim.amount).toLocaleString()}</div>
        <div>Description: {claim.description}</div>
      </dl>
      {claim.receipt_path ? (
        <p className="mt-3"><Link className="text-sm text-blue-700" href={`/app/claims/${claim.id}/receipt`}>Open receipt</Link></p>
      ) : null}
      <DecisionForm claimId={claim.id} status={claim.status as ClaimStatus} />
    </section>
  );
}
