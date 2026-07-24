"use client";

import { useActionState, useState } from "react";
import { signInWithPassword, signUpWithPassword } from "@/app/actions";

type ActionResult = { error?: string; ok?: boolean; needsConfirmation?: boolean } | null;

async function signInAction(_prev: ActionResult, formData: FormData) {
  return signInWithPassword(formData);
}

async function signUpAction(_prev: ActionResult, formData: FormData) {
  return signUpWithPassword(formData);
}

export function LoginForm({ next }: { next?: string }) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [signInState, signInFormAction, signInPending] = useActionState<ActionResult, FormData>(
    signInAction,
    null,
  );
  const [signUpState, signUpFormAction, signUpPending] = useActionState<ActionResult, FormData>(
    signUpAction,
    null,
  );

  if (signUpState?.needsConfirmation) {
    return (
      <div className="rounded-2xl bg-pink-50 p-6 text-center text-pink-900">
        <p className="text-lg font-semibold">Sprawdź skrzynkę! 📬</p>
        <p className="mt-1 text-sm text-pink-700">
          Wysłaliśmy link potwierdzający na Twój e-mail. Kliknij go, żeby aktywować konto, a
          potem zaloguj się tutaj.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex rounded-full bg-pink-50 p-1 text-sm font-medium">
        <button
          type="button"
          onClick={() => setMode("signin")}
          className={`flex-1 rounded-full py-2 transition ${mode === "signin" ? "bg-white shadow-sm text-pink-700" : "text-pink-500"}`}
        >
          Zaloguj się
        </button>
        <button
          type="button"
          onClick={() => setMode("signup")}
          className={`flex-1 rounded-full py-2 transition ${mode === "signup" ? "bg-white shadow-sm text-pink-700" : "text-pink-500"}`}
        >
          Zarejestruj się
        </button>
      </div>

      {mode === "signin" ? (
        <form action={signInFormAction} className="flex flex-col gap-3">
          {next && <input type="hidden" name="next" value={next} />}
          <input
            type="email"
            name="email"
            required
            placeholder="ty@przyklad.pl"
            className="rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-pink-400"
          />
          <input
            type="password"
            name="password"
            required
            placeholder="Hasło"
            className="rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-pink-400"
          />
          {signInState?.error && <p className="text-sm text-red-600">{signInState.error}</p>}
          <button
            type="submit"
            disabled={signInPending}
            className="rounded-full bg-pink-300 px-4 py-3 font-semibold text-pink-950 transition hover:bg-pink-400 disabled:opacity-60"
          >
            {signInPending ? "Logowanie…" : "Zaloguj się"}
          </button>
        </form>
      ) : (
        <form action={signUpFormAction} className="flex flex-col gap-3">
          {next && <input type="hidden" name="next" value={next} />}
          <input
            type="email"
            name="email"
            required
            placeholder="ty@przyklad.pl"
            className="rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-pink-400"
          />
          <input
            type="password"
            name="password"
            required
            minLength={6}
            placeholder="Hasło (min. 6 znaków)"
            className="rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-pink-400"
          />
          {signUpState?.error && <p className="text-sm text-red-600">{signUpState.error}</p>}
          <button
            type="submit"
            disabled={signUpPending}
            className="rounded-full bg-violet-300 px-4 py-3 font-semibold text-violet-950 transition hover:bg-violet-400 disabled:opacity-60"
          >
            {signUpPending ? "Rejestrowanie…" : "Zarejestruj się"}
          </button>
        </form>
      )}
    </div>
  );
}
