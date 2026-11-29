import { redirect } from "next/navigation";
import { getProfile } from "@/lib/profile";
import { createAdminSupabase } from "@/lib/supabase/admin";

export async function adminDb() {
  const profile = await getProfile();
  if (!profile || profile.role !== "admin") redirect("/app");
  const admin = createAdminSupabase();
  if (!admin) redirect("/app");
  return admin;
}
