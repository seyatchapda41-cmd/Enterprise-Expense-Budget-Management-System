import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { saveClaimAction } from "@/app/actions/claims";
import { ActionForm } from "@/components/action-form";
import { getProfile } from "@/lib/profile";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ClaimPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (profile.role === "admin") redirect(`/admin/claims/${id}`);
  const supabase = await createServerSupabase();
  const { data: claim } = await supabase!
    .from("claims")
    .select("*, expense_categories(name, receipt_required)")
    .eq("id", id)
    .maybeSingle();
  if (!claim) notFound();

  const category = claim.expense_categories as
    | { name: string; receipt_required: boolean }
    | { name: string; receipt_required: boolean }[]
    | null;
  const categoryName = Array.isArray(category) ? category[0]?.name : category?.name;
  const editable = ["draft", "rejected"].includes(claim.status);
  const { data: categories } = editable
    ? await supabase!.from("expense_categories").select("id, name").order("name")
    : { data: [] };

  return (
    <section className="max-w-lg">
      <h1 className="text-2xl font-semibold">{categoryName || "Claim"}</h1>
      {error === "receipt" ? (
        <p className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          This category needs a receipt before the claim can be submitted. The draft was kept.
        </p>
      ) : null}
      <p className="mt-2 text-sm uppercase text-slate-500">{claim.status}</p>
      {claim.budget_warning ? (
        <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">{claim.budget_warning}</p>
      ) : null}
      {claim.decision_note ? <p className="mt-3 text-sm">Note: {claim.decision_note}</p> : null}
      {claim.receipt_path ? (
        <p className="mt-3">
          <Link className="text-sm text-blue-700" href={`/app/claims/${claim.id}/receipt`}>Open receipt</Link>
        </p>
      ) : null}
      {editable ? (
        <div className="mt-6">
          <ActionForm action={saveClaimAction} submitLabel="Save draft">
            <input name="claimId" type="hidden" value={claim.id} />
            <label className="block text-sm">
              Date
              <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" defaultValue={claim.expense_date} name="expenseDate" type="date" required />
            </label>
            <label className="block text-sm">
              Category
              <select className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" defaultValue={claim.category_id} name="categoryId" required>
                {(categories ?? []).map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              Amount
              <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" defaultValue={claim.amount} name="amount" type="number" min="0.01" step="0.01" required />
            </label>
            <label className="block text-sm">
              Description
              <textarea className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" defaultValue={claim.description} name="description" required />
            </label>
            <label className="block text-sm">
              Replace receipt
              <input className="mt-1 w-full text-sm" name="receipt" type="file" />
            </label>
            <button className="rounded-md border border-slate-300 px-3 py-2 text-sm" name="intent" type="submit" value="submit">
              Submit
            </button>
          </ActionForm>
        </div>
      ) : (
        <dl className="mt-6 space-y-2 text-sm">
          <div>Date: {claim.expense_date}</div>
          <div>Amount: {Number(claim.amount).toLocaleString()}</div>
          <div>Description: {claim.description}</div>
        </dl>
      )}
    </section>
  );
}
