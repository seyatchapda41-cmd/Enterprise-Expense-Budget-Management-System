import Link from "next/link";
import { DecisionForm } from "@/components/decision-form";
import { adminDb } from "@/lib/admin-db";

export const dynamic = "force-dynamic";

export default async function AdminClaimsPage() {
  const admin = await adminDb();
  const { data } = await admin
    .from("claims")
    .select("id, amount, status, expense_date, description, profiles(full_name), expense_categories(name)")
    .order("created_at", { ascending: false });

  return (
    <section>
      <h1 className="text-2xl font-semibold">Claims</h1>
      <ul className="mt-6 space-y-3">
        {(data ?? []).length === 0 ? <li className="text-sm text-slate-500">No claims yet.</li> : null}
        {(data ?? []).map((claim) => {
          const person = claim.profiles as { full_name: string } | { full_name: string }[] | null;
          const category = claim.expense_categories as { name: string } | { name: string }[] | null;
          const name = Array.isArray(person) ? person[0]?.full_name : person?.full_name;
          const categoryName = Array.isArray(category) ? category[0]?.name : category?.name;
          return (
            <li key={claim.id} className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link className="font-medium" href={`/admin/claims/${claim.id}`}>{categoryName || "Claim"} · {name}</Link>
                  <p className="text-sm text-slate-500">{claim.expense_date} · {claim.description}</p>
                </div>
                <p className="text-sm">{Number(claim.amount).toLocaleString()} · {claim.status}</p>
              </div>
              <DecisionForm claimId={claim.id} status={claim.status} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
