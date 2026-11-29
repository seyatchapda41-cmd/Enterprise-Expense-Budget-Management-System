import { adminDb } from "@/lib/admin-db";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const admin = await adminDb();
  const { data } = await admin
    .from("audit_events")
    .select("id, action, entity, created_at, profiles(full_name)")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <section>
      <h1 className="text-2xl font-semibold">Audit</h1>
      <p className="mt-2 text-sm text-slate-600">These rows are a record. The desk does not edit or delete them.</p>
      <ul className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
        {(data ?? []).length === 0 ? <li className="px-4 py-4 text-sm text-slate-500">No events yet.</li> : null}
        {(data ?? []).map((row) => {
          const person = row.profiles as { full_name: string } | { full_name: string }[] | null;
          const name = Array.isArray(person) ? person[0]?.full_name : person?.full_name;
          return (
            <li key={row.id} className="px-4 py-3 text-sm">
              <span className="font-medium">{row.action}</span>
              <span className="text-slate-500"> · {row.entity} · {name || "System"} · {new Date(row.created_at).toLocaleString()}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
