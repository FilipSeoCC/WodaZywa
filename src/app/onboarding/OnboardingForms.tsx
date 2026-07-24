"use client";

import { useActionState } from "react";
import { createHousehold, joinHousehold } from "@/app/actions";

type ActionResult = { error?: string } | null;

async function createAction(_prev: ActionResult, formData: FormData) {
  return createHousehold(formData);
}

async function joinAction(_prev: ActionResult, formData: FormData) {
  return joinHousehold(formData);
}

export function OnboardingForms() {
  const [createState, createFormAction, createPending] = useActionState<ActionResult, FormData>(
    createAction,
    null,
  );
  const [joinState, joinFormAction, joinPending] = useActionState<ActionResult, FormData>(
    joinAction,
    null,
  );

  return (
    <>
      <form action={createFormAction} className="flex flex-col gap-3 rounded-2xl bg-slate-50 p-5">
        <h2 className="font-semibold text-slate-800">Załóż nowy domek</h2>
        <input
          name="name"
          required
          placeholder="np. Domek Ninki"
          className="rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-sky-400"
        />
        <input
          name="displayName"
          placeholder="Twoje imię (opcjonalnie)"
          className="rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-sky-400"
        />
        {createState?.error && <p className="text-sm text-red-600">{createState.error}</p>}
        <button
          type="submit"
          disabled={createPending}
          className="rounded-xl bg-pink-300 px-4 py-3 font-semibold text-pink-950 hover:bg-pink-400 disabled:opacity-60"
        >
          {createPending ? "Tworzę…" : "Utwórz domek"}
        </button>
      </form>

      <div className="text-center text-sm text-slate-500">albo</div>

      <form action={joinFormAction} className="flex flex-col gap-3 rounded-2xl bg-slate-50 p-5">
        <h2 className="font-semibold text-slate-800">Dołącz kodem zaproszenia</h2>
        <input
          name="code"
          required
          placeholder="np. a1b2c3d4"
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
        {joinState?.error && <p className="text-sm text-red-600">{joinState.error}</p>}
        <button
          type="submit"
          disabled={joinPending}
          className="rounded-xl bg-violet-300 px-4 py-3 font-semibold text-violet-950 hover:bg-violet-400 disabled:opacity-60"
        >
          {joinPending ? "Dołączam…" : "Dołącz do domku"}
        </button>
      </form>
    </>
  );
}
