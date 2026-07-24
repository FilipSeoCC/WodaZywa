"use client";

import { useState, useTransition } from "react";
import { updateProduct, toggleArchiveProduct, addToShoppingList } from "@/app/actions";
import type { Product } from "@/lib/types";
import { ProductForm } from "@/app/products/ProductForm";

export function ProductRow({ product, householdId }: { product: Product; householdId: string }) {
  const [editing, setEditing] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (editing) {
    return (
      <ProductForm
        submitLabel="Zapisz zmiany"
        initial={{
          name: product.name,
          icon: product.icon,
          unit: product.unit,
          minThreshold: product.min_threshold,
          criticalThreshold: product.critical_threshold,
          defaultRestockQty: product.default_restock_qty,
        }}
        onCancel={() => setEditing(false)}
        onSubmit={async (input) => {
          const res = await updateProduct(product.id, input);
          if (!res?.error) setEditing(false);
          return res;
        }}
      />
    );
  }

  return (
    <div
      className={`flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 ${product.is_archived ? "opacity-50" : ""}`}
    >
      <div>
        <p className="font-semibold text-slate-800">
          {product.icon} {product.name}
        </p>
        <p className="text-xs text-slate-500">
          próg: {product.min_threshold} · krytyczny: {product.critical_threshold} · paczka:{" "}
          {product.default_restock_qty} {product.unit}
        </p>
      </div>
      <div className="flex gap-2 text-sm">
        <button onClick={() => setEditing(true)} className="text-pink-500">
          Edytuj
        </button>
        <button
          disabled={isPending}
          onClick={() => startTransition(async () => { await addToShoppingList(householdId, product.id); })}
          className="text-slate-500"
        >
          + Lista
        </button>
        <button
          disabled={isPending}
          onClick={() => startTransition(async () => { await toggleArchiveProduct(product.id, !product.is_archived); })}
          className="text-slate-500"
        >
          {product.is_archived ? "Przywróć" : "Archiwizuj"}
        </button>
      </div>
    </div>
  );
}
