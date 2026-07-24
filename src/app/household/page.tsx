import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentHouseholdId } from "@/lib/household";
import { InviteButton } from "@/app/household/InviteButton";
import { JoinAnotherHouseholdForm } from "@/app/household/JoinAnotherHouseholdForm";
import { signOut } from "@/app/actions";

export default async function HouseholdPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const householdId = await getCurrentHouseholdId(supabase, user.id);
  if (!householdId) redirect("/onboarding");

  const { data: household } = await supabase
    .from("households")
    .select("name")
    .eq("id", householdId)
    .single();

  const { data: members } = await supabase
    .from("household_members")
    .select("user_id, display_name, joined_at")
    .eq("household_id", householdId)
    .order("joined_at", { ascending: true });

  return (
    <main className="mx-auto max-w-md px-5 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">{household?.name}</h1>
        <Link href="/" className="text-sm text-pink-500">
          ← Wróć
        </Link>
      </div>

      <section className="mb-6">
        <h2 className="mb-2 text-sm font-semibold text-slate-500">Domownicy</h2>
        <ul className="flex flex-col gap-2">
          {(members ?? []).map((m) => (
            <li
              key={m.user_id}
              className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3"
            >
              <span className="font-medium text-slate-800">
                {m.display_name ?? "domownik"} {m.user_id === user.id && "(Ty)"}
              </span>
              <span className="text-xs text-slate-500">
                dołączył {new Date(m.joined_at).toLocaleDateString("pl-PL")}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-sm font-semibold text-slate-500">Zaproś domownika</h2>
        <InviteButton householdId={householdId} />
      </section>

      <section className="mb-6">
        <JoinAnotherHouseholdForm />
      </section>

      <form action={signOut}>
        <button className="w-full rounded-xl bg-slate-100 px-4 py-3 font-semibold text-slate-600">
          Wyloguj się
        </button>
      </form>
    </main>
  );
}
