import { redirect } from "next/navigation";
import { getProfile } from "@/lib/profile";
import { createAdminSupabase } from "@/lib/supabase/admin";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const profile = await getProfile();
  if (!profile) redirect("/login");
  const admin = createAdminSupabase();
  if (!admin) redirect("/app");
  const { data: claim } = await admin.from("claims").select("employee_id, receipt_path").eq("id", id).maybeSingle();
  if (!claim?.receipt_path) redirect("/app");
  if (profile.role !== "admin" && claim.employee_id !== profile.id) redirect("/app");
  const { data } = await admin.storage.from("receipts").createSignedUrl(claim.receipt_path, 60);
  if (!data?.signedUrl) redirect("/app");
  redirect(data.signedUrl);
}
