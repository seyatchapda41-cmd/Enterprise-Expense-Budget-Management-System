"use client";

import { decideClaimAction } from "@/app/actions/claims";
import type { ClaimStatus } from "@/lib/types";
import { useState } from "react";

export function DecisionForm({ claimId, status }: { claimId: string; status: ClaimStatus }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  if (status !== "submitted" && status !== "approved") return null;

  return (
    <form
      className="mt-3 space-y-2"
      action={async (formData) => {
        setPending(true);
        setError(null);
        const result = await decideClaimAction(formData);
        setPending(false);
        if (result?.error) setError(result.error);
      }}
    >
      <input name="claimId" type="hidden" value={claimId} />
      <label className="block text-sm">
        Note
        <input className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" name="note" />
      </label>
      <div className="flex flex-wrap gap-2">
        {status === "submitted" ? (
          <>
            <button className="rounded-md bg-slate-900 px-3 py-2 text-sm text-white" disabled={pending} name="decision" value="approve">
              Approve
            </button>
            <button className="rounded-md border border-slate-300 px-3 py-2 text-sm" disabled={pending} name="decision" value="reject">
              Reject
            </button>
          </>
        ) : (
          <button className="rounded-md bg-slate-900 px-3 py-2 text-sm text-white" disabled={pending} name="decision" value="pay">
            Mark paid
          </button>
        )}
      </div>
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
    </form>
  );
}
