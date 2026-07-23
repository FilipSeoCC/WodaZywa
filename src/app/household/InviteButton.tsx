"use client";

import { useState, useTransition } from "react";
import { createInvite } from "@/app/actions";

export function InviteButton({ householdId }: { householdId: string }) {
  const [isPending, startTransition] = useTransition();
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="rounded-2xl bg-slate-50 p-5">
      <button
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const res = await createInvite(householdId);
            if (res.error) setError(res.error);
            else if (res.code) setCode(res.code);
          })
        }
        className="rounded-xl bg-pink-300 px-4 py-3 font-semibold text-pink-950 hover:bg-pink-400 disabled:opacity-60"
      >
        {isPending ? "Generuję…" : "Wygeneruj zaproszenie"}
      </button>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      {code && (
        <div className="mt-4 rounded-xl bg-white p-4 text-center">
          <p className="text-sm text-slate-500">Kod zaproszenia (ważny 14 dni):</p>
          <p className="mt-1 text-2xl font-bold tracking-widest text-slate-900">{code}</p>
          <p className="mt-2 text-xs text-slate-400">
            Druga osoba wpisuje ten kod na ekranie &bdquo;Dołącz do domku&rdquo; po założeniu konta.
          </p>
        </div>
      )}
    </div>
  );
}
