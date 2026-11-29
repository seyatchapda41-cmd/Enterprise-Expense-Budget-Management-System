import { createAdminSupabase } from "@/lib/supabase/admin";

export async function recordAudit(input: {
  actorId: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  detail?: Record<string, unknown>;
}) {
  const admin = createAdminSupabase();
  if (!admin) return;
  await admin.from("audit_events").insert({
    actor_id: input.actorId,
    action: input.action,
    entity: input.entity,
    entity_id: input.entityId ?? null,
    detail: input.detail ?? {},
  });
}
