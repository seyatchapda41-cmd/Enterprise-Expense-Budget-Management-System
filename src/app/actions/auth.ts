"use server";

import { redirect } from "next/navigation";
import { recordAudit } from "@/lib/audit";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

function cleanEmail(value: FormDataEntryValue | null) {
  return String(value ?? "").trim().toLowerCase();
}

export async function signInAction(formData: FormData) {
  const email = cleanEmail(formData.get("email"));
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/app");
  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await createServerSupabase();
  if (!supabase) return { error: "The database is not configured." };
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "That email and password do not match an account." };

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  const home = profile?.role === "admin" ? "/admin" : "/app";
  const safeNext = next === home || next.startsWith(`${home}/`) ? next : home;
  redirect(safeNext);
}

export async function signOutAction() {
  const supabase = await createServerSupabase();
  await supabase?.auth.signOut({ scope: "local" });
  redirect("/");
}

export async function setupAdminAction(formData: FormData) {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = cleanEmail(formData.get("email"));
  const password = String(formData.get("password") ?? "");
  const company = String(formData.get("company") ?? "").trim();
  if (!fullName || !email || password.length < 8) {
    return { error: "Enter a name, email, and a password of at least 8 characters." };
  }

  const admin = createAdminSupabase();
  if (!admin) return { error: "The service role key is missing, so the first admin cannot be created." };

  const { count } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin");
  if ((count ?? 0) > 0) return { error: "An admin already exists. Sign in instead." };

  if (company) await admin.from("organization").update({ name: company }).eq("id", 1);

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, role: "admin" },
  });
  if (error || !data.user) return { error: error?.message ?? "The admin could not be created." };

  const { error: profileError } = await admin.from("profiles").insert({
    id: data.user.id,
    email,
    full_name: fullName,
    role: "admin",
    department_id: null,
  });
  if (profileError) return { error: profileError.message };

  await recordAudit({
    actorId: data.user.id,
    action: "admin.create",
    entity: "profile",
    entityId: data.user.id,
    detail: { email },
  });

  const supabase = await createServerSupabase();
  if (!supabase) return { error: "The admin was saved. Sign in on the login page." };
  const signedIn = await supabase.auth.signInWithPassword({ email, password });
  if (signedIn.error) return { error: "The admin was saved. Sign in on the login page." };
  redirect("/admin");
}
