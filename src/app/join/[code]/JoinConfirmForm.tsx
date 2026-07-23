"use client";

import { useActionState } from "react";
import { joinHousehold } from "@/app/actions";

type ActionResult = { error?: string } | null;

export function JoinConfirmForm({ code }: { code: string }) {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(
    async (_prev, formData) => joinHousehold(formData),
    null,
  );

  return (
    <form action={formAction} className="flex w-full flex-col gap-3">
      <input type="hidden" name="code" value={code} />
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-pink-300 px-4 py-3 font-semibold text-pink-950 transition hover:bg-pink-400 disabled:opacity-60"
      >
        {pending ? "Dołączam…" : "Dołącz do domku"}
      </button>
    </form>
  );
}
