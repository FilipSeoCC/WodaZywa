export type Household = {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
};

export type HouseholdMember = {
  id: string;
  household_id: string;
  user_id: string;
  display_name: string | null;
  joined_at: string;
};

export type Product = {
  id: string;
  household_id: string;
  name: string;
  icon: string;
  unit: string;
  min_threshold: number;
  critical_threshold: number;
  default_restock_qty: number;
  is_archived: boolean;
  created_at: string;
};

export type ProductStock = {
  product_id: string;
  current_qty: number;
  updated_at: string;
};

export type ProductWithStock = Product & {
  product_stock: ProductStock | null;
};

export type StockOperation = {
  id: string;
  product_id: string;
  household_id: string;
  user_id: string;
  type: "increment" | "decrement" | "restock" | "correction";
  delta: number;
  resulting_qty: number;
  note: string | null;
  created_at: string;
};

export type StockStatus = "ok" | "low" | "critical" | "empty";

export function getStockStatus(product: Pick<Product, "min_threshold" | "critical_threshold">, qty: number): StockStatus {
  if (qty <= 0) return "empty";
  if (qty <= product.critical_threshold) return "critical";
  if (qty <= product.min_threshold) return "low";
  return "ok";
}

export const STATUS_COPY: Record<StockStatus, { headline: string; tone: string }> = {
  ok: { headline: "Tak. Sytuacja jest pod kontrolą.", tone: "ok" },
  low: { headline: "Tak, ale zaczyna się robić niebezpiecznie.", tone: "low" },
  critical: { headline: "Nie. Filip, jedź do sklepu.", tone: "critical" },
  empty: { headline: "Katastrofa. Nie ma ani jednej butelki.", tone: "empty" },
};
