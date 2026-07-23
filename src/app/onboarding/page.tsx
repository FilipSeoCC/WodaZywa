import { OnboardingForms } from "@/app/onboarding/OnboardingForms";

export default function OnboardingPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-6 py-10">
      <div className="text-center">
        <div className="mb-2 text-5xl">🏠</div>
        <h1 className="text-2xl font-bold text-slate-900">Załóż albo dołącz do domku</h1>
        <p className="mt-2 text-slate-500">
          Domek to wasze wspólne gospodarstwo — Ty i Twoi domownicy widzicie w nim ten sam zapas.
        </p>
      </div>

      <OnboardingForms />
    </main>
  );
}
