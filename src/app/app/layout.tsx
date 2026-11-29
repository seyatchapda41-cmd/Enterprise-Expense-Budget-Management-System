import { redirect } from "next/navigation";
import { MissingAccount, Shell } from "@/components/shell";
import { getProfile } from "@/lib/profile";

export const dynamic = "force-dynamic";

export default async function EmployeeLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  if (!profile) return <MissingAccount />;
  if (profile.role === "admin") redirect("/admin");
  return <Shell profile={profile}>{children}</Shell>;
}
