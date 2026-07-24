import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentHouseholdId } from "@/lib/household";
import type { Product } from "@/lib/types";
import { ShoppingListItemRow } from "@/app/shopping-list/ShoppingListItemRow";
import { AddProductToList } from "@/app/shopping-list/AddProductToList";

export default async function ShoppingListPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const householdId = await getCurrentHouseholdId(supabase, user.id);
  if (!householdId) redirect("/onboarding");

  const { data: items } = await supabase
    .from("shopping_list_items")
    .select("id, added_by, products(id, name, icon)")
    .eq("household_id", householdId)
    .is("resolved_at", null)
    .order("added_at", { ascending: true });

  const { data: members } = await supabase
    .from("household_members")
    .select("user_id, display_name")
    .eq("household_id", householdId);
  const nameByUser = new Map((members ?? []).map((m) => [m.user_id, m.display_name ?? "domownik"]));

  const { data: products } = await supabase
    .from("products")
    .select("*")
    .eq("household_id", householdId)
    .eq("is_archived", false);

  const listedProductIds = new Set(
    (items ?? []).map((i) => {
      const p = i.products as unknown as { id: string } | { id: string }[] | null;
      return Array.isArray(p) ? p[0]?.id : p?.id;
    }),
  );
  const availableProducts = ((products as Product[]) ?? []).filter((p) => !listedProductIds.has(p.id));

  return (
    <main className="mx-auto max-w-md px-5 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Lista zakupów</h1>
        <Link href="/" className="text-sm text-pink-500">
          ← Wróć
        </Link>
      </div>

      <ul className="mb-6 flex flex-col gap-3">
        {(items ?? []).map((item) => {
          const product = Array.isArray(item.products) ? item.products[0] : item.products;
          if (!product) return null;
          return (
            <ShoppingListItemRow
              key={item.id}
              itemId={item.id}
              icon={product.icon}
              name={product.name}
              addedByName={nameByUser.get(item.added_by) ?? "domownik"}
            />
          );
        })}
        {(!items || items.length === 0) && (
          <p className="text-center text-slate-500">Lista jest pusta — wszystko pod kontrolą.</p>
        )}
      </ul>

      <h2 className="mb-2 text-sm font-semibold text-slate-500">Dodaj produkt do listy</h2>
      <AddProductToList householdId={householdId} availableProducts={availableProducts} />
    </main>
  );
}
