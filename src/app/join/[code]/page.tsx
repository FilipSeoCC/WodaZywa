import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { JoinConfirmForm } from "./JoinConfirmForm";

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/join/${code}`)}`);
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-gradient-to-b from-pink-100 via-violet-50 to-white px-6">
      <div className="flex w-full max-w-sm flex-col items-center gap-4 text-center">
        <div className="text-5xl">🐶💧</div>
        <h1 className="text-xl font-bold text-slate-900">Zaproszenie do domku</h1>
        <p className="text-slate-500">
          Ktoś zaprosił Cię do wspólnego pilnowania zapasów. Jedno kliknięcie i widzicie to samo.
        </p>
        <JoinConfirmForm code={code} />
      </div>
    </main>
  );
}
