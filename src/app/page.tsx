import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentHouseholdId } from "@/lib/household";
import { getStockStatus, STATUS_COPY, type Product, type ProductStock } from "@/lib/types";
import { QuickActions } from "@/app/QuickActions";
import { BottleVisual } from "@/app/BottleVisual";
import { RealtimeListener } from "@/app/RealtimeListener";
import { AlertEffects } from "@/app/AlertEffects";
import { UndoButton } from "@/app/UndoButton";

export default async function HomePage() {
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

  const { data: products } = await supabase
    .from("products")
    .select("*, product_stock(*)")
    .eq("household_id", householdId)
    .eq("is_archived", false)
    .order("created_at", { ascending: true });

  const mainProduct = products?.[0] as (Product & { product_stock: ProductStock | null }) | undefined;

  if (!mainProduct) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-slate-500">Brak produktów w tym domku jeszcze.</p>
      </main>
    );
  }

  const qty = mainProduct.product_stock?.current_qty ?? 0;
  const status = getStockStatus(mainProduct, qty);
  const copy = STATUS_COPY[status];

  const { data: lastOp } = await supabase
    .from("stock_operations")
    .select("delta, type, created_at, user_id")
    .eq("product_id", mainProduct.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let lastActorName: string | null = null;
  if (lastOp) {
    const { data: member } = await supabase
      .from("household_members")
      .select("display_name")
      .eq("household_id", householdId)
      .eq("user_id", lastOp.user_id)
      .maybeSingle();
    lastActorName = member?.display_name ?? "ktoś z domowników";
  }

  const toneBg: Record<string, string> = {
    ok: "from-sky-100 to-white",
    low: "from-amber-100 to-white",
    critical: "from-orange-200 to-white",
    empty: "from-red-200 to-white",
  };

  return (
    <main className={`min-h-dvh bg-gradient-to-b ${toneBg[status]} px-5 pb-10 pt-8`}>
      <RealtimeListener householdId={householdId} />
      <AlertEffects status={status} qty={qty} />
      <div className="mx-auto flex max-w-md flex-col gap-6">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-400">{household?.name}</p>
            <h1 className="text-xl font-bold text-slate-900">Czy Ninka ma wodę?</h1>
          </div>
          <nav className="flex gap-3 text-sm text-slate-500">
            <Link href="/shopping-list">Zakupy</Link>
            <Link href="/products">Produkty</Link>
            <Link href="/history">Historia</Link>
            <Link href="/household">Domek</Link>
          </nav>
        </header>

        <section className="rounded-3xl bg-white/70 p-6 text-center shadow-sm backdrop-blur">
          <p className="text-2xl font-bold text-slate-900">{copy.headline}</p>
          <div className="mt-4">
            <BottleVisual qty={qty} />
          </div>
          <p className="mt-3 text-4xl font-extrabold text-slate-900">
            {qty} <span className="text-lg font-medium text-slate-400">{mainProduct.unit}</span>
          </p>
          {lastOp && lastActorName && (
            <p className="mt-2 text-sm text-slate-400">
              Ostatnia zmiana: {lastActorName} · {new Date(lastOp.created_at).toLocaleString("pl-PL")}
            </p>
          )}
        </section>

        <QuickActions
          productId={mainProduct.id}
          restockQty={mainProduct.default_restock_qty}
          currentQty={qty}
        />

        {lastOp && <UndoButton productId={mainProduct.id} />}
      </div>
    </main>
  );
}
