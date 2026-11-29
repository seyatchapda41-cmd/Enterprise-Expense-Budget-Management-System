import Link from "next/link";
import { signOutAction } from "@/app/actions/auth";
import type { Profile } from "@/lib/types";

const LINKS = [
  { href: "/app", label: "Dashboard" },
  { href: "/app/claims/new", label: "New claim" },
];

export function Shell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3">
          <Link href="/app" className="font-semibold">
            Employee desk
          </Link>
          <nav className="flex min-w-0 flex-1 gap-3 overflow-x-auto text-sm text-slate-600">
            {LINKS.map((link) => (
              <Link key={link.href} href={link.href} className="shrink-0 hover:text-slate-900">
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="text-sm text-slate-500">
            {profile.fullName}
            {profile.departmentName ? <span className="ml-2">{profile.departmentName}</span> : null}
          </div>
          <form action={signOutAction}>
            <button className="text-sm text-slate-600" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}

export function MissingAccount() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
      <h1 className="text-2xl font-semibold">This account is not on the company books</h1>
      <p className="mt-2 text-sm text-slate-600">Sign out, then use the admin or employee email created for this system.</p>
      <form action={signOutAction} className="mt-4">
        <button className="rounded-md bg-slate-900 px-3 py-2 text-sm text-white" type="submit">
          Sign out
        </button>
      </form>
    </main>
  );
}
