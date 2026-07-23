"use client";

import { createProduct } from "@/app/actions";
import { ProductForm } from "@/app/products/ProductForm";

export function AddProductForm({ householdId }: { householdId: string }) {
  return (
    <ProductForm
      submitLabel="Dodaj produkt"
      showInitialQty
      onSubmit={(input) => createProduct(householdId, input)}
    />
  );
}
