"use client";

import { useActionState, useState } from "react";
import { joinHousehold } from "@/app/actions";

type ActionResult = { error?: string } | null;

async function action(_prev: ActionResult, formData: FormData) {
  return joinHousehold(formData);
}

export function JoinAnotherHouseholdForm() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(action, null);

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="text-sm text-pink-500 underline">
        Dołącz do innego domku kodem zaproszenia
      </button>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-2xl bg-slate-50 p-5">
      <p className="text-sm text-slate-500">
        Dołączenie do innego domku nie usuwa Twojego obecnego — po prostu przełącza widok na
        nowo dołączony (jest on wtedy traktowany jako aktualny).
      </p>
      <input
        name="code"
        required
        placeholder="np. a1b2c3d4e5f6"
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        className="rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-sky-400"
      />
      <input
        name="displayName"
        placeholder="Twoje imię (opcjonalnie)"
        className="rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-sky-400"
      />
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="flex-1 rounded-xl bg-slate-200 px-4 py-3 font-semibold text-slate-700"
        >
          Anuluj
        </button>
        <button
          type="submit"
          disabled={pending}
          className="flex-1 rounded-xl bg-violet-300 px-4 py-3 font-semibold text-violet-950 disabled:opacity-60"
        >
          {pending ? "Dołączam…" : "Dołącz"}
        </button>
      </div>
    </form>
  );
}
