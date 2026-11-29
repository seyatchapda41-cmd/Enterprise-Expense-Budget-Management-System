"use server";

import { revalidatePath } from "next/cache";
import { recordAudit } from "@/lib/audit";
import { periodRange } from "@/lib/budget";
import { getProfile } from "@/lib/profile";
import { createAdminSupabase } from "@/lib/supabase/admin";

async function requireAdmin() {
  const profile = await getProfile();
  const admin = createAdminSupabase();
  if (!profile || profile.role !== "admin" || !admin) return null;
  return { profile, admin };
}

export async function createDepartmentAction(formData: FormData) {
  const gate = await requireAdmin();
  if (!gate) return { error: "Only an admin can add a department." };
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Enter a department name." };
  const { data, error } = await gate.admin.from("departments").insert({ name }).select("id").single();
  if (error) return { error: error.message };
  await recordAudit({
    actorId: gate.profile.id,
    action: "department.create",
    entity: "department",
    entityId: data.id,
    detail: { name },
  });
  revalidatePath("/admin/departments");
  return { ok: true };
}

export async function createCategoryAction(formData: FormData) {
  const gate = await requireAdmin();
  if (!gate) return { error: "Only an admin can add a category." };
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Enter a category name." };
  const receiptRequired = formData.get("receiptRequired") === "on";
  const { data, error } = await gate.admin
    .from("expense_categories")
    .insert({ name, receipt_required: receiptRequired })
    .select("id")
    .single();
  if (error) return { error: error.message };
  await recordAudit({
    actorId: gate.profile.id,
    action: "category.create",
    entity: "category",
    entityId: data.id,
    detail: { name, receiptRequired },
  });
  revalidatePath("/admin/categories");
  return { ok: true };
}

export async function createEmployeeAction(formData: FormData) {
  const gate = await requireAdmin();
  if (!gate) return { error: "Only an admin can add an employee." };
  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const departmentId = String(formData.get("departmentId") ?? "");
  if (!fullName || !email || password.length < 8 || !departmentId) {
    return { error: "Enter a name, email, department, and a password of at least 8 characters." };
  }

  const { data, error } = await gate.admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, role: "employee" },
  });
  if (error || !data.user) return { error: error?.message ?? "The employee could not be created." };

  const { error: profileError } = await gate.admin.from("profiles").insert({
    id: data.user.id,
    email,
    full_name: fullName,
    role: "employee",
    department_id: departmentId,
  });
  if (profileError) return { error: profileError.message };

  await recordAudit({
    actorId: gate.profile.id,
    action: "employee.create",
    entity: "profile",
    entityId: data.user.id,
    detail: { email, departmentId },
  });
  revalidatePath("/admin/people");
  return { ok: true };
}

export async function createBudgetAction(formData: FormData) {
  const gate = await requireAdmin();
  if (!gate) return { error: "Only an admin can set a budget." };
  const departmentId = String(formData.get("departmentId") ?? "");
  const categoryId = String(formData.get("categoryId") ?? "");
  const kind = formData.get("kind") === "quarter" ? "quarter" : "month";
  const year = Number(formData.get("year"));
  const index = Number(formData.get("index"));
  const amount = Number(formData.get("amount"));
  if (!departmentId || !categoryId || !year || !index || !Number.isFinite(amount) || amount < 0) {
    return { error: "Choose a department, category, period, and an amount of zero or more." };
  }
  const period = periodRange(kind, year, index);
  const { data, error } = await gate.admin
    .from("budgets")
    .upsert(
      {
        department_id: departmentId,
        category_id: categoryId,
        period_start: period.start,
        period_end: period.end,
        amount,
      },
      { onConflict: "department_id,category_id,period_start,period_end" },
    )
    .select("id")
    .single();
  if (error) return { error: error.message };
  await recordAudit({
    actorId: gate.profile.id,
    action: "budget.set",
    entity: "budget",
    entityId: data.id,
    detail: { amount, ...period, departmentId, categoryId },
  });
  revalidatePath("/admin/budgets");
  revalidatePath("/admin");
  return { ok: true };
}
