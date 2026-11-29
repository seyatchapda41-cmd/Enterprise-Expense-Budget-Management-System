import { redirect } from "next/navigation";
import { setupAdminAction } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";
import { WelcomeScreen } from "@/components/welcome";
import { createAdminSupabase } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const admin = createAdminSupabase();
  if (admin) {
    const { count } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin");
    if ((count ?? 0) > 0) redirect("/login");
  }

  return (
    <WelcomeScreen>
      <p className="text-sm font-medium uppercase tracking-wide text-slate-500">Welcome</p>
      <h1 className="mt-2 text-3xl font-semibold">Create the admin</h1>
      <p className="mt-2 text-sm text-slate-600">This account sets budgets, decides claims, and creates employees. It can be created once.</p>
      <div className="mt-6">
        <ActionForm action={setupAdminAction} submitLabel="Create admin">
          <label className="block text-sm">
            Company name
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="company" />
          </label>
          <label className="block text-sm">
            Your name
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="fullName" required />
          </label>
          <label className="block text-sm">
            Email
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="email" type="email" required />
          </label>
          <label className="block text-sm">
            Password
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="password" type="password" minLength={8} required />
          </label>
        </ActionForm>
      </div>
    </WelcomeScreen>
  );
}
