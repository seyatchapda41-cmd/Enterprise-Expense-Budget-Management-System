import Link from "next/link";
import { WelcomeScreen } from "@/components/welcome";
import { APP_NAME } from "@/lib/config";
import { createAdminSupabase } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const admin = createAdminSupabase();
  let needsSetup = false;
  if (admin) {
    const { count } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin");
    needsSetup = (count ?? 0) === 0;
  }

  return (
    <WelcomeScreen>
      <p className="text-sm font-medium uppercase tracking-wide text-slate-500">Welcome</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">{APP_NAME}</h1>
      <p className="mt-3 text-slate-600">
        Employees submit claims. The admin sets the budget, approves or rejects each claim, and records when it is paid.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link className="rounded-md bg-slate-900 px-4 py-2 text-sm text-white" href="/login">
          Sign in
        </Link>
        {needsSetup ? (
          <Link className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm" href="/setup">
            Create the admin
          </Link>
        ) : null}
      </div>
    </WelcomeScreen>
  );
}
