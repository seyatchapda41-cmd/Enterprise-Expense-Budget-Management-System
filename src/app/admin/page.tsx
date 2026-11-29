import Link from "next/link";
import { adminDb } from "@/lib/admin-db";
import { getProfile } from "@/lib/profile";
import { DashboardWelcome } from "@/components/welcome";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [admin, profile] = await Promise.all([adminDb(), getProfile()]);
  const [{ data: budgets }, { data: claims }, { data: org }] = await Promise.all([
    admin.from("budgets").select("amount, department_id, period_start, period_end, departments(name)"),
    admin.from("claims").select("amount, status, department_id, expense_date"),
    admin.from("organization").select("name, currency").eq("id", 1).single(),
  ]);

  const currency = org?.currency ?? "XAF";
  const budgetTotal = (budgets ?? []).reduce((sum, row) => sum + Number(row.amount), 0);
  const sumStatus = (status: string) =>
    (claims ?? []).filter((row) => row.status === status).reduce((sum, row) => sum + Number(row.amount), 0);
  const waitingCount = (claims ?? []).filter((row) => row.status === "submitted").length;
  const cards = [
    ["Budget", budgetTotal],
    ["Waiting approval", sumStatus("submitted")],
    ["Approved, not paid", sumStatus("approved")],
    ["Paid", sumStatus("paid")],
    ["Remaining", budgetTotal - sumStatus("paid")],
  ];

  const byPeriod = new Map<string, { label: string; budget: number; paid: number }>();
  for (const row of budgets ?? []) {
    const department = row.departments as { name: string } | { name: string }[] | null;
    const name = Array.isArray(department) ? department[0]?.name : department?.name;
    const key = `${row.department_id}:${row.period_start}:${row.period_end}`;
    const current = byPeriod.get(key) ?? {
      label: `${name || "Department"} · ${row.period_start} to ${row.period_end}`,
      budget: 0,
      paid: 0,
    };
    current.budget += Number(row.amount);
    byPeriod.set(key, current);
  }
  for (const row of claims ?? []) {
    if (row.status !== "paid") continue;
    for (const [key, current] of byPeriod) {
      const departmentId = key.slice(0, key.indexOf(":"));
      const [, start, end] = key.split(":");
      if (row.department_id === departmentId && row.expense_date >= start && row.expense_date <= end) {
        current.paid += Number(row.amount);
      }
    }
  }

  return (
    <section>
      <DashboardWelcome
        role="Admin"
        name={profile?.fullName || "Admin"}
        detail={`${org?.name ?? "Company"} · amounts are in ${currency}. Only paid claims reduce the remaining budget.`}
      />
      <div className="mt-6 flex flex-wrap gap-2">
        <Link className="rounded-md bg-slate-900 px-3 py-2 text-sm text-white" href="/admin/claims">
          Review claims{waitingCount ? ` (${waitingCount})` : ""}
        </Link>
        <Link className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" href="/admin/budgets">Budgets</Link>
        <Link className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" href="/admin/people">People</Link>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(([label, value], index) => (
          <div key={String(label)} className="dash-in rounded-lg border border-slate-200 bg-white p-4" style={{ animationDelay: `${0.08 + index * 0.06}s` }}>
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-semibold">{Number(value).toLocaleString()}</p>
          </div>
        ))}
      </div>
      <h2 className="mt-8 text-lg font-semibold">By department and period</h2>
      <ul className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
        {[...byPeriod.values()].length === 0 ? (
          <li className="px-4 py-4 text-sm text-slate-500">No budgets yet.</li>
        ) : (
          [...byPeriod.values()].map((row) => (
            <li key={row.label} className="flex flex-col gap-1 px-4 py-3 text-sm sm:flex-row sm:justify-between">
              <span>{row.label}</span>
              <span>Paid {row.paid.toLocaleString()} of {row.budget.toLocaleString()} · remaining {(row.budget - row.paid).toLocaleString()}</span>
            </li>
          ))
        )}
      </ul>
    </section>
  );
}
