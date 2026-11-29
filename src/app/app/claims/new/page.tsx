import { redirect } from "next/navigation";
import { saveClaimAction } from "@/app/actions/claims";
import { ActionForm } from "@/components/action-form";
import { getProfile } from "@/lib/profile";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function NewClaimPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (profile.role !== "employee") redirect("/admin");
  const supabase = await createServerSupabase();
  const [{ data: categories }, { data: org }] = await Promise.all([
    supabase!.from("expense_categories").select("id, name, receipt_required").order("name"),
    supabase!.from("organization").select("currency").eq("id", 1).maybeSingle(),
  ]);
  const currency = org?.currency ?? "XAF";

  return (
    <section className="max-w-lg">
      <h1 className="text-2xl font-semibold">New claim</h1>
      <p className="mt-2 text-sm text-slate-600">Save a draft, or submit it. After you submit, only the admin can change the decision.</p>
      <div className="mt-6">
        <ActionForm action={saveClaimAction} submitLabel="Save draft">
          <label className="block text-sm">
            Date
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="expenseDate" type="date" required />
          </label>
          <label className="block text-sm">
            Category
            <select className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="categoryId" required>
              <option value="">Choose</option>
              {(categories ?? []).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}{item.receipt_required ? " · receipt required" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            Amount ({currency})
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="amount" type="number" min="0.01" step="0.01" required />
          </label>
          <label className="block text-sm">
            Description
            <textarea className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="description" required />
          </label>
          <label className="block text-sm">
            Receipt
            <input className="mt-1 w-full text-sm" name="receipt" type="file" />
          </label>
          <button className="rounded-md border border-slate-300 px-3 py-2 text-sm" name="intent" type="submit" value="submit">
            Submit
          </button>
        </ActionForm>
      </div>
    </section>
  );
}
