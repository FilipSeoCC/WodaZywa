"use client";

import { useState, useTransition } from "react";
import { createInvite } from "@/app/actions";

export function InviteButton({ householdId }: { householdId: string }) {
  const [isPending, startTransition] = useTransition();
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const link = code && typeof window !== "undefined" ? `${window.location.origin}/join/${code}` : null;

  return (
    <div className="rounded-2xl bg-slate-50 p-5">
      <button
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            setCopied(false);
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

      {link && (
        <div className="mt-4 rounded-xl bg-white p-4 text-center">
          <p className="text-sm text-slate-500">Link zaproszenia (ważny 14 dni):</p>
          <p className="mt-1 break-all text-sm font-medium text-pink-600">{link}</p>
          <button
            onClick={async () => {
              await navigator.clipboard.writeText(link);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="mt-3 rounded-full bg-violet-200 px-4 py-2 text-sm font-semibold text-violet-800 hover:bg-violet-300"
          >
            {copied ? "Skopiowano! ✓" : "📋 Kopiuj link"}
          </button>
          <p className="mt-3 text-xs text-slate-500">
            Wyślij ten link drugiej osobie — po zalogowaniu/rejestracji wystarczy jedno kliknięcie,
            bez ręcznego wpisywania kodu.
          </p>
        </div>
      )}
    </div>
  );
}
