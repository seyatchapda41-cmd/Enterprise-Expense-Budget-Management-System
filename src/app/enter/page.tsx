import { redirect } from "next/navigation";
import { MissingAccount } from "@/components/shell";
import { getProfile } from "@/lib/profile";

export const dynamic = "force-dynamic";

export default async function EnterPage() {
  const profile = await getProfile();
  if (!profile) return <MissingAccount />;
  redirect(profile.role === "admin" ? "/admin" : "/app");
}
