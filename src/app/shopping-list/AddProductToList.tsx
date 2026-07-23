"use client";

import { useState, useTransition } from "react";
import { addToShoppingList } from "@/app/actions";
import type { Product } from "@/lib/types";

export function AddProductToList({
  householdId,
  availableProducts,
}: {
  householdId: string;
  availableProducts: Product[];
}) {
  const [selected, setSelected] = useState(availableProducts[0]?.id ?? "");
  const [isPending, startTransition] = useTransition();

  if (availableProducts.length === 0) return null;

  return (
    <div className="flex gap-2">
      <select
        value={selected}
        onChange={(e) => setSelected(e.target.value)}
        className="flex-1 rounded-xl border border-slate-200 px-3 py-3"
      >
        {availableProducts.map((p) => (
          <option key={p.id} value={p.id}>
            {p.icon} {p.name}
          </option>
        ))}
      </select>
      <button
        disabled={isPending || !selected}
        onClick={() => startTransition(async () => { await addToShoppingList(householdId, selected); })}
        className="rounded-xl bg-violet-300 px-4 py-3 font-semibold text-violet-950 disabled:opacity-60"
      >
        Dodaj
      </button>
    </div>
  );
}
