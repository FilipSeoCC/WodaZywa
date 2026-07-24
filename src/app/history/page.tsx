import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentHouseholdId } from "@/lib/household";

const TYPE_LABEL: Record<string, string> = {
  increment: "➕ dodano",
  decrement: "🥤 wypito",
  restock: "🛒 dokupiono",
  correction: "✏️ korekta",
};

export default async function HistoryPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const householdId = await getCurrentHouseholdId(supabase, user.id);
  if (!householdId) redirect("/onboarding");

  const { data: operations } = await supabase
    .from("stock_operations")
    .select("id, type, delta, resulting_qty, note, created_at, user_id, products(name, icon)")
    .eq("household_id", householdId)
    .order("created_at", { ascending: false })
    .limit(100);

  const { data: members } = await supabase
    .from("household_members")
    .select("user_id, display_name")
    .eq("household_id", householdId);

  const nameByUser = new Map((members ?? []).map((m) => [m.user_id, m.display_name ?? "domownik"]));

  return (
    <main className="mx-auto max-w-md px-5 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Historia zmian</h1>
        <Link href="/" className="text-sm text-pink-500">
          ← Wróć
        </Link>
      </div>

      <ul className="flex flex-col gap-3">
        {(operations ?? []).map((op) => {
          const product = Array.isArray(op.products) ? op.products[0] : op.products;
          return (
            <li key={op.id} className="rounded-2xl bg-slate-50 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-800">
                  {product?.icon} {product?.name}
                </span>
                <span className="text-slate-500">
                  {new Date(op.created_at).toLocaleString("pl-PL")}
                </span>
              </div>
              <p className="mt-1 text-slate-600">
                {nameByUser.get(op.user_id) ?? "domownik"} · {TYPE_LABEL[op.type] ?? op.type} ·{" "}
                {op.delta > 0 ? `+${op.delta}` : op.delta} → {op.resulting_qty}
              </p>
              {op.note && <p className="mt-0.5 text-xs text-slate-500">{op.note}</p>}
            </li>
          );
        })}
        {(!operations || operations.length === 0) && (
          <p className="text-center text-slate-500">Brak zmian jeszcze.</p>
        )}
      </ul>
    </main>
  );
}
