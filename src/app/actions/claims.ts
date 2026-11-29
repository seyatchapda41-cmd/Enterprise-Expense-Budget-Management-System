"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { recordAudit } from "@/lib/audit";
import { budgetWarning } from "@/lib/budget";
import { getProfile } from "@/lib/profile";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import type { ClaimStatus } from "@/lib/types";

async function warningFor(departmentId: string, categoryId: string, date: string, amount: number) {
  const admin = createAdminSupabase();
  if (!admin) return null;
  const { data: lines } = await admin
    .from("budgets")
    .select("amount, period_start, period_end")
    .eq("department_id", departmentId)
    .eq("category_id", categoryId);
  const line = (lines ?? []).find((row) => date >= row.period_start && date <= row.period_end);
  if (!line) return budgetWarning(amount, null, 0);
  const { data: paidRows } = await admin
    .from("claims")
    .select("amount")
    .eq("department_id", departmentId)
    .eq("category_id", categoryId)
    .eq("status", "paid")
    .gte("expense_date", line.period_start)
    .lte("expense_date", line.period_end);
  const paid = (paidRows ?? []).reduce((sum, row) => sum + Number(row.amount), 0);
  return budgetWarning(amount, Number(line.amount), paid);
}

async function storeReceipt(claimId: string, file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0) return null;
  const admin = createAdminSupabase();
  if (!admin) return { error: "The receipt could not be stored." };
  const safeName = file.name.replace(/[^\w.-]+/g, "-").slice(0, 80);
  const path = `${claimId}/${Date.now()}-${safeName}`;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const { error } = await admin.storage.from("receipts").upload(path, bytes, {
    contentType: file.type || "application/octet-stream",
    upsert: false,
  });
  if (error) return { error: error.message };
  return { path };
}

export async function saveClaimAction(formData: FormData) {
  const profile = await getProfile();
  if (!profile || profile.role !== "employee" || !profile.departmentId) {
    return { error: "Only an employee can save a claim." };
  }
  const supabase = await createServerSupabase();
  if (!supabase) return { error: "The database is not configured." };

  const claimId = String(formData.get("claimId") ?? "");
  const expenseDate = String(formData.get("expenseDate") ?? "");
  const categoryId = String(formData.get("categoryId") ?? "");
  const amount = Number(formData.get("amount"));
  const description = String(formData.get("description") ?? "").trim();
  const intent = String(formData.get("intent") ?? "draft");
  if (!expenseDate || !categoryId || !description || !Number.isFinite(amount) || amount <= 0) {
    return { error: "Enter a date, category, amount above zero, and a description." };
  }

  let id = claimId;
  if (!id) {
    const { data, error } = await supabase
      .from("claims")
      .insert({
        employee_id: profile.id,
        department_id: profile.departmentId,
        category_id: categoryId,
        expense_date: expenseDate,
        amount,
        description,
        status: "draft",
      })
      .select("id")
      .single();
    if (error || !data) return { error: error?.message ?? "The draft could not be saved." };
    id = data.id;
  }

  const stored = await storeReceipt(id, formData.get("receipt"));
  if (stored && "error" in stored) return { error: stored.error };

  const { data: category } = await supabase
    .from("expense_categories")
    .select("receipt_required")
    .eq("id", categoryId)
    .maybeSingle();
  const { data: existing } = await supabase.from("claims").select("receipt_path").eq("id", id).maybeSingle();
  const receiptPath = stored && "path" in stored ? stored.path : existing?.receipt_path ?? null;

  if (intent === "submit" && category?.receipt_required && !receiptPath) {
    await supabase
      .from("claims")
      .update({
        category_id: categoryId,
        expense_date: expenseDate,
        amount,
        description,
        receipt_path: receiptPath,
        status: "draft",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);
    redirect(`/app/claims/${id}?error=receipt`);
  }

  const warning = intent === "submit" ? await warningFor(profile.departmentId, categoryId, expenseDate, amount) : null;
  const status: ClaimStatus = intent === "submit" ? "submitted" : "draft";
  const { error } = await supabase
    .from("claims")
    .update({
      category_id: categoryId,
      expense_date: expenseDate,
      amount,
      description,
      receipt_path: receiptPath,
      status,
      budget_warning: warning,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) return { error: error.message };

  if (status === "submitted") {
    await recordAudit({
      actorId: profile.id,
      action: "claim.submit",
      entity: "claim",
      entityId: id,
      detail: { amount, warning },
    });
  }
  revalidatePath("/app");
  redirect(`/app/claims/${id}`);
}

export async function decideClaimAction(formData: FormData) {
  const profile = await getProfile();
  const admin = createAdminSupabase();
  if (!profile || profile.role !== "admin" || !admin) return { error: "Only an admin can decide a claim." };

  const claimId = String(formData.get("claimId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  const { data: claim } = await admin.from("claims").select("id, employee_id, status, amount").eq("id", claimId).maybeSingle();
  if (!claim) return { error: "That claim was not found." };
  if (claim.employee_id === profile.id) return { error: "You cannot decide your own claim." };

  let status: ClaimStatus | null = null;
  if (decision === "approve" && claim.status === "submitted") status = "approved";
  if (decision === "reject" && claim.status === "submitted") {
    if (!note) return { error: "A rejection needs a note." };
    status = "rejected";
  }
  if (decision === "pay" && claim.status === "approved") status = "paid";
  if (!status) return { error: "That decision is not available for this claim." };

  const { error } = await admin
    .from("claims")
    .update({ status, decision_note: note || null, updated_at: new Date().toISOString() })
    .eq("id", claimId);
  if (error) return { error: error.message };

  const action = status === "approved" ? "claim.approve" : status === "rejected" ? "claim.reject" : "claim.pay";
  await recordAudit({
    actorId: profile.id,
    action,
    entity: "claim",
    entityId: claimId,
    detail: { note, amount: claim.amount },
  });
  revalidatePath("/admin/claims");
  revalidatePath("/admin");
  revalidatePath(`/admin/claims/${claimId}`);
  revalidatePath(`/app/claims/${claimId}`);
  return { ok: true };
}
