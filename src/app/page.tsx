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
import { JoinedBanner } from "@/app/JoinedBanner";
import { ElvisBadge } from "@/app/ElvisBadge";
import { NotificationPopup, type CriticalNotification } from "@/app/NotificationPopup";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ joined?: string }>;
}) {
  const { joined } = await searchParams;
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
    ok: "from-pink-100 via-violet-50 to-white",
    low: "from-yellow-100 via-pink-50 to-white",
    critical: "from-orange-200 via-pink-100 to-white",
    empty: "from-rose-200 via-pink-100 to-white",
  };

  const navItems = [
    { href: "/shopping-list", label: "Zakupy", icon: "🛍️" },
    { href: "/products", label: "Produkty", icon: "🧴" },
    { href: "/history", label: "Historia", icon: "📖" },
    { href: "/podsumowanie", label: "Podsumowanie", icon: "🔔" },
    { href: "/household", label: "Domek", icon: "🏡" },
  ];

  const { data: unreadNotifications } = await supabase
    .from("notifications")
    .select("id, products(icon, name, unit, product_stock(current_qty))")
    .eq("household_id", householdId)
    .eq("type", "critical_stock")
    .is("read_at", null)
    .order("created_at", { ascending: true });

  const criticalNotifications: CriticalNotification[] = (unreadNotifications ?? [])
    .map((n) => {
      const product = Array.isArray(n.products) ? n.products[0] : n.products;
      if (!product) return null;
      const stock = Array.isArray(product.product_stock) ? product.product_stock[0] : product.product_stock;
      return {
        id: n.id,
        productIcon: product.icon,
        productName: product.name,
        qty: stock?.current_qty ?? 0,
        unit: product.unit,
      };
    })
    .filter((n): n is CriticalNotification => n !== null);

  return (
    <main className={`min-h-dvh bg-gradient-to-b ${toneBg[status]} px-5 pb-10 pt-8`}>
      <RealtimeListener householdId={householdId} />
      <AlertEffects status={status} qty={qty} />
      <div className="fixed inset-x-4 top-4 z-50 flex flex-col gap-2">
        <JoinedBanner show={joined === "1"} />
        <NotificationPopup notifications={criticalNotifications} />
      </div>
      <div className="mx-auto flex max-w-md flex-col gap-6">
        <header className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-violet-500">{household?.name}</p>
              <h1 className="text-xl font-bold text-slate-900">Czy Ninka ma wodę?</h1>
            </div>
            <ElvisBadge />
          </div>

          <nav className="flex flex-wrap gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-2 text-sm font-medium text-violet-700 shadow-sm transition hover:bg-white active:scale-95"
              >
                <span>{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </nav>
        </header>

        <section className="rounded-3xl bg-white/70 p-6 text-center shadow-sm backdrop-blur">
          <p className="text-2xl font-bold text-slate-900">{copy.headline}</p>
          <div className="mt-4">
            <BottleVisual qty={qty} />
          </div>
          <p className="mt-3 text-4xl font-extrabold text-slate-900">
            {qty} <span className="text-lg font-medium text-slate-500">{mainProduct.unit}</span>
          </p>
          {lastOp && lastActorName && (
            <p className="mt-2 text-sm text-slate-500">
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
