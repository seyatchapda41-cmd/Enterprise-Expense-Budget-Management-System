import { cache } from "react";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Profile, Role } from "@/lib/types";

export const getProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createServerSupabase();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, department_id, departments(name)")
    .eq("id", user.id)
    .maybeSingle();
  if (!data) return null;

  const department = data.departments as { name: string } | { name: string }[] | null;
  const departmentName = Array.isArray(department) ? department[0]?.name ?? null : department?.name ?? null;

  return {
    id: data.id,
    email: data.email,
    fullName: data.full_name,
    role: data.role as Role,
    departmentId: data.department_id,
    departmentName,
  };
});
