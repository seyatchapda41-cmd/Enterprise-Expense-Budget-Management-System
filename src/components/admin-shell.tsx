import Link from "next/link";
import { signOutAction } from "@/app/actions/auth";
import type { Profile } from "@/lib/types";

const LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/claims", label: "Claims" },
  { href: "/admin/budgets", label: "Budgets" },
  { href: "/admin/departments", label: "Departments" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/people", label: "People" },
  { href: "/admin/audit", label: "Audit" },
];

export function AdminShell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh overflow-x-clip bg-slate-100 text-slate-900">
      <header className="bg-slate-900 text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3">
          <Link href="/admin" className="font-semibold">
            Admin desk
          </Link>
          <nav className="flex min-w-0 flex-1 gap-3 overflow-x-auto text-sm text-slate-300">
            {LINKS.map((link) => (
              <Link key={link.href} href={link.href} className="shrink-0 hover:text-white">
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="text-sm text-slate-300">{profile.fullName}</div>
          <form action={signOutAction}>
            <button className="text-sm text-slate-300" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
