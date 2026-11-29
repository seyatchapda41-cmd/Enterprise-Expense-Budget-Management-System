import Link from "next/link";
import { signInAction } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";
import { WelcomeScreen } from "@/components/welcome";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <WelcomeScreen>
      <p className="text-sm font-medium uppercase tracking-wide text-slate-500">Welcome back</p>
      <h1 className="mt-2 text-3xl font-semibold">Sign in</h1>
      <p className="mt-2 text-sm text-slate-600">An admin opens the admin desk. An employee opens the employee desk.</p>
      <div className="mt-6">
        <ActionForm action={signInAction} submitLabel="Sign in">
          <input name="next" type="hidden" value={next || "/enter"} />
          <label className="block text-sm">
            Email
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="email" type="email" required />
          </label>
          <label className="block text-sm">
            Password
            <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="password" type="password" required />
          </label>
        </ActionForm>
      </div>
      <Link className="mt-6 inline-block text-sm text-slate-600" href="/">
        Back
      </Link>
    </WelcomeScreen>
  );
}
