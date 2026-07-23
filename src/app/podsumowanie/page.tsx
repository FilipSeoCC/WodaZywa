import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentHouseholdId } from "@/lib/household";

const TYPE_LABEL: Record<string, string> = {
  critical_stock: "🚨 Krytyczny zapas",
};

export default async function PodsumowaniePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const householdId = await getCurrentHouseholdId(supabase, user.id);
  if (!householdId) redirect("/onboarding");

  const { data: notifications } = await supabase
    .from("notifications")
    .select("id, type, created_at, read_at, products(icon, name)")
    .eq("household_id", householdId)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <main className="mx-auto max-w-md px-5 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Podsumowanie</h1>
        <Link href="/" className="text-sm text-pink-500">
          ← Wróć
        </Link>
      </div>

      <ul className="flex flex-col gap-3">
        {(notifications ?? []).map((n) => {
          const product = Array.isArray(n.products) ? n.products[0] : n.products;
          return (
            <li
              key={n.id}
              className={`rounded-2xl p-4 ${n.read_at ? "bg-slate-50" : "bg-rose-100"}`}
            >
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-800">
                  {TYPE_LABEL[n.type] ?? n.type}
                  {product && (
                    <>
                      {" "}
                      · {product.icon} {product.name}
                    </>
                  )}
                </span>
                <span className="text-slate-400">
                  {new Date(n.created_at).toLocaleString("pl-PL")}
                </span>
              </div>
              {!n.read_at && <p className="mt-1 text-xs font-medium text-rose-600">Nieprzeczytane</p>}
            </li>
          );
        })}
        {(!notifications || notifications.length === 0) && (
          <p className="text-center text-slate-400">Brak alertów — Elvis nie ma nic do zgłoszenia.</p>
        )}
      </ul>
    </main>
  );
}
