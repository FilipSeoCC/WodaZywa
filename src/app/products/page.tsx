import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentHouseholdId } from "@/lib/household";
import type { Product } from "@/lib/types";
import { ProductRow } from "@/app/products/ProductRow";
import { AddProductForm } from "@/app/products/AddProductForm";

export default async function ProductsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const householdId = await getCurrentHouseholdId(supabase, user.id);
  if (!householdId) redirect("/onboarding");

  const { data: products } = await supabase
    .from("products")
    .select("*")
    .eq("household_id", householdId)
    .order("created_at", { ascending: true });

  return (
    <main className="mx-auto max-w-md px-5 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Produkty</h1>
        <Link href="/" className="text-sm text-pink-500">
          ← Wróć
        </Link>
      </div>

      <div className="mb-6 flex flex-col gap-3">
        {((products as Product[]) ?? []).map((p) => (
          <ProductRow key={p.id} product={p} householdId={householdId} />
        ))}
        {(!products || products.length === 0) && (
          <p className="text-center text-slate-400">Brak produktów jeszcze.</p>
        )}
      </div>

      <h2 className="mb-2 text-sm font-semibold text-slate-500">Dodaj nowy produkt</h2>
      <AddProductForm householdId={householdId} />
    </main>
  );
}
