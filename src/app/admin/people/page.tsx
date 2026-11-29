import { createEmployeeAction } from "@/app/actions/org";
import { ActionForm } from "@/components/action-form";
import { adminDb } from "@/lib/admin-db";

export const dynamic = "force-dynamic";

export default async function PeoplePage() {
  const admin = await adminDb();
  const [{ data: people }, { data: departments }] = await Promise.all([
    admin.from("profiles").select("id, full_name, email, role, departments(name)").order("full_name"),
    admin.from("departments").select("id, name").order("name"),
  ]);
  return (
    <section className="max-w-lg">
      <h1 className="text-2xl font-semibold">People</h1>
      <ul className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
        {(people ?? []).map((person) => {
          const department = person.departments as { name: string } | { name: string }[] | null;
          const departmentName = Array.isArray(department) ? department[0]?.name : department?.name;
          return (
            <li key={person.id} className="px-4 py-3 text-sm">
              <span className="font-medium">{person.full_name}</span>
              <span className="text-slate-500"> · {person.role}{departmentName ? ` · ${departmentName}` : ""}</span>
              <span className="block text-slate-500">{person.email}</span>
            </li>
          );
        })}
      </ul>
      <div className="mt-6">
        <ActionForm action={createEmployeeAction} submitLabel="Create employee">
          <label className="block text-sm">Name<input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="fullName" required /></label>
          <label className="block text-sm">Email<input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="email" type="email" required /></label>
          <label className="block text-sm">Password<input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="password" type="password" minLength={8} required /></label>
          <label className="block text-sm">
            Department
            <select className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="departmentId" required>
              <option value="">Choose</option>
              {(departments ?? []).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
            </select>
          </label>
        </ActionForm>
      </div>
    </section>
  );
}
