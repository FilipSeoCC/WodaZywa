import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-gradient-to-b from-sky-100 to-white px-6">
      <div className="w-full max-w-sm text-center">
        <div className="mb-2 text-5xl">💧</div>
        <h1 className="text-2xl font-bold text-slate-900">Czy Ninka ma wodę?</h1>
        <p className="mt-1 text-sm italic text-slate-400">
          Aplikacja, która pilnuje domowych zapasów, zanim ich brak zdąży wywołać awanturę.
        </p>
        <p className="mt-3 mb-8 text-slate-500">
          Zaloguj się albo załóż konto e-mailem i hasłem.
        </p>
        <LoginForm />
      </div>
    </main>
  );
}
