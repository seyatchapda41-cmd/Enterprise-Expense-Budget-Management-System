import Link from "next/link";
import { redirect } from "next/navigation";
import { DashboardWelcome } from "@/components/welcome";
import { getProfile } from "@/lib/profile";
import { createServerSupabase } from "@/lib/supabase/server";
import type { ClaimStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const STATUSES: ClaimStatus[] = ["draft", "submitted", "approved", "rejected", "paid"];

export default async function EmployeeDashboardPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (profile.role === "admin") redirect("/admin");

  const supabase = await createServerSupabase();
  const [{ data }, { data: org }] = await Promise.all([
    supabase!
      .from("claims")
      .select("id, expense_date, amount, status, description, expense_categories(name)")
      .eq("employee_id", profile.id)
      .order("created_at", { ascending: false }),
    supabase!.from("organization").select("currency").eq("id", 1).maybeSingle(),
  ]);

  const claims = data ?? [];
  const currency = org?.currency ?? "XAF";
  const count = (status: ClaimStatus) => claims.filter((claim) => claim.status === status).length;
  const money = (status: ClaimStatus) =>
    claims.filter((claim) => claim.status === status).reduce((sum, claim) => sum + Number(claim.amount), 0);

  return (
    <section>
      <DashboardWelcome
        role="Employee"
        name={profile.fullName}
        detail={
          profile.departmentName
            ? `${profile.departmentName}. You only see your own claims. Amounts are in ${currency}.`
            : `You only see your own claims. Amounts are in ${currency}.`
        }
      />
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {STATUSES.map((status, index) => (
          <div key={status} className="dash-in rounded-lg border border-slate-200 bg-white p-4" style={{ animationDelay: `${0.08 + index * 0.06}s` }}>
            <p className="text-sm capitalize text-slate-500">{status}</p>
            <p className="mt-1 text-2xl font-semibold">{count(status)}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-500">Waiting on the admin</p>
          <p className="mt-1 text-2xl font-semibold">{money("submitted").toLocaleString()} {currency}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-500">Paid to you</p>
          <p className="mt-1 text-2xl font-semibold">{money("paid").toLocaleString()} {currency}</p>
        </div>
      </div>
      <div className="mt-8 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Recent claims</h2>
        <Link className="rounded-md bg-slate-900 px-3 py-2 text-sm text-white" href="/app/claims/new">New claim</Link>
      </div>
      <ul className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
        {claims.length === 0 ? (
          <li className="px-4 py-6 text-sm text-slate-500">No claims yet.</li>
        ) : (
          claims.map((claim) => {
            const category = claim.expense_categories as { name: string } | { name: string }[] | null;
            const name = Array.isArray(category) ? category[0]?.name : category?.name;
            return (
              <li key={claim.id}>
                <Link className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50" href={`/app/claims/${claim.id}`}>
                  <span>
                    <span className="block font-medium">{name || "Claim"}</span>
                    <span className="text-sm text-slate-500">{claim.expense_date} · {claim.description}</span>
                  </span>
                  <span className="shrink-0 text-sm">{Number(claim.amount).toLocaleString()} · {claim.status}</span>
                </Link>
              </li>
            );
          })
        )}
      </ul>
    </section>
  );
}
