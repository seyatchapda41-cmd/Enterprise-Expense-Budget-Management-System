import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { MissingAccount } from "@/components/shell";
import { getProfile } from "@/lib/profile";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  if (!profile) return <MissingAccount />;
  if (profile.role !== "admin") redirect("/app");
  return <AdminShell profile={profile}>{children}</AdminShell>;
}
