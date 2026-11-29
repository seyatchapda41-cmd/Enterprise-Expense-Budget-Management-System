import { createBudgetAction } from "@/app/actions/org";
import { ActionForm } from "@/components/action-form";
import { adminDb } from "@/lib/admin-db";

export const dynamic = "force-dynamic";

export default async function BudgetsPage() {
  const admin = await adminDb();
  const year = new Date().getFullYear();
  const [{ data: budgets }, { data: departments }, { data: categories }] = await Promise.all([
    admin.from("budgets").select("id, amount, period_start, period_end, departments(name), expense_categories(name)").order("period_start"),
    admin.from("departments").select("id, name").order("name"),
    admin.from("expense_categories").select("id, name").order("name"),
  ]);

  return (
    <section>
      <h1 className="text-2xl font-semibold">Budgets</h1>
      <ul className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
        {(budgets ?? []).length === 0 ? <li className="px-4 py-4 text-sm text-slate-500">No budgets yet.</li> : null}
        {(budgets ?? []).map((row) => {
          const department = row.departments as { name: string } | { name: string }[] | null;
          const category = row.expense_categories as { name: string } | { name: string }[] | null;
          const departmentName = Array.isArray(department) ? department[0]?.name : department?.name;
          const categoryName = Array.isArray(category) ? category[0]?.name : category?.name;
          return (
            <li key={row.id} className="px-4 py-3 text-sm">
              {departmentName} · {categoryName} · {row.period_start} to {row.period_end} · {Number(row.amount).toLocaleString()}
            </li>
          );
        })}
      </ul>
      <div className="mt-6 max-w-lg">
        <ActionForm action={createBudgetAction} submitLabel="Save budget">
          <label className="block text-sm">Department
            <select className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="departmentId" required>
              <option value="">Choose</option>
              {(departments ?? []).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
            </select>
          </label>
          <label className="block text-sm">Category
            <select className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="categoryId" required>
              <option value="">Choose</option>
              {(categories ?? []).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
            </select>
          </label>
          <label className="block text-sm">Period
            <select className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="kind" defaultValue="month">
              <option value="month">Month</option>
              <option value="quarter">Quarter</option>
            </select>
          </label>
          <label className="block text-sm">Year
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="year" type="number" defaultValue={year} required />
          </label>
          <label className="block text-sm">Month (1–12) or quarter (1–4)
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="index" type="number" min="1" max="12" required />
          </label>
          <label className="block text-sm">Amount
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="amount" type="number" min="0" step="0.01" required />
          </label>
        </ActionForm>
      </div>
    </section>
  );
}
