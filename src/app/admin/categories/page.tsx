import { createCategoryAction } from "@/app/actions/org";
import { ActionForm } from "@/components/action-form";
import { adminDb } from "@/lib/admin-db";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const admin = await adminDb();
  const { data } = await admin.from("expense_categories").select("id, name, receipt_required").order("name");
  return (
    <section className="max-w-lg">
      <h1 className="text-2xl font-semibold">Categories</h1>
      <ul className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
        {(data ?? []).length === 0 ? <li className="px-4 py-4 text-sm text-slate-500">No categories yet.</li> : null}
        {(data ?? []).map((row) => (
          <li key={row.id} className="px-4 py-3 text-sm">{row.name}{row.receipt_required ? " · receipt required" : ""}</li>
        ))}
      </ul>
      <div className="mt-6">
        <ActionForm action={createCategoryAction} submitLabel="Add category">
          <label className="block text-sm">
            Name
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="name" required />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input name="receiptRequired" type="checkbox" defaultChecked />
            Receipt required
          </label>
        </ActionForm>
      </div>
    </section>
  );
}
