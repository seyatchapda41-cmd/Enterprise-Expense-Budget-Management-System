"use client";

import { useState } from "react";

export function ActionForm({
  action,
  submitLabel,
  children,
}: {
  action: (formData: FormData) => Promise<{ error?: string; ok?: boolean } | void>;
  submitLabel: string;
  children: React.ReactNode;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  return (
    <form
      className="space-y-3"
      action={async (formData) => {
        setPending(true);
        setError(null);
        setSaved(false);
        const result = await action(formData);
        setPending(false);
        if (result && "error" in result && result.error) setError(result.error);
        if (result && "ok" in result && result.ok) setSaved(true);
      }}
    >
      {children}
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      {saved ? <p className="text-sm text-green-700">Saved.</p> : null}
      <button className="rounded-md bg-slate-900 px-3 py-2 text-sm text-white disabled:opacity-60" disabled={pending} type="submit">
        {pending ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}
