"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSiteOrigin } from "@/lib/site-url";

// Only allow same-origin relative paths, so this can't be abused as an open redirect.
function safeNext(next: FormDataEntryValue | null): string | null {
  const value = String(next ?? "");
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

export async function signUpWithPassword(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));
  if (!email || !password) return { error: "Podaj e-mail i hasło." };
  if (password.length < 6) return { error: "Hasło musi mieć min. 6 znaków." };

  const supabase = await createClient();
  const origin = getSiteOrigin();
  const redirectTo = next
    ? `${origin}/auth/callback?next=${encodeURIComponent(next)}`
    : `${origin}/auth/callback`;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: redirectTo },
  });

  if (error) return { error: error.message };

  if (!data.session) {
    return { ok: true, needsConfirmation: true };
  }

  redirect(next ?? "/onboarding");
}

export async function signInWithPassword(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));
  if (!email || !password) return { error: "Podaj e-mail i hasło." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) return { error: "Nieprawidłowy e-mail lub hasło." };

  redirect(next ?? "/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function createHousehold(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const displayName = String(formData.get("displayName") ?? "").trim() || null;
  if (!name) return { error: "Podaj nazwę domku." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("create_household", {
    p_name: name,
    p_display_name: displayName,
  });

  if (error) return { error: error.message };

  revalidatePath("/");
  redirect("/");
}

export async function joinHousehold(formData: FormData) {
  const code = String(formData.get("code") ?? "").trim().toLowerCase();
  const displayName = String(formData.get("displayName") ?? "").trim() || null;
  if (!code) return { error: "Podaj kod zaproszenia." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("join_household_via_invite", {
    p_code: code,
    p_display_name: displayName,
  });

  if (error) return { error: "Nie udało się dołączyć: " + error.message };

  revalidatePath("/");
  redirect("/?joined=1");
}

export async function createInvite(householdId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Musisz być zalogowany." };

  const { data, error } = await supabase
    .from("household_invites")
    .insert({ household_id: householdId, created_by: user.id })
    .select("code")
    .single();

  if (error) return { error: error.message };

  revalidatePath("/household");
  return { code: data.code as string };
}

export async function applyStockChange(
  productId: string,
  delta: number,
  type: "increment" | "decrement" | "restock" | "correction",
  options?: { note?: string; absoluteQty?: number },
) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("apply_stock_change", {
    p_product_id: productId,
    p_delta: delta,
    p_type: type,
    p_note: options?.note ?? null,
    p_absolute_qty: options?.absoluteQty ?? null,
  });

  if (error) return { error: error.message };

  revalidatePath("/");
  revalidatePath("/history");
  return { ok: true };
}

export type ProductInput = {
  name: string;
  icon: string;
  unit: string;
  minThreshold: number;
  criticalThreshold: number;
  defaultRestockQty: number;
  initialQty?: number;
};

export async function createProduct(householdId: string, input: ProductInput) {
  if (!input.name.trim()) return { error: "Podaj nazwę produktu." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("create_product", {
    p_household_id: householdId,
    p_name: input.name.trim(),
    p_icon: input.icon.trim() || "📦",
    p_unit: input.unit.trim() || "sztuka",
    p_min_threshold: input.minThreshold,
    p_critical_threshold: input.criticalThreshold,
    p_default_restock_qty: input.defaultRestockQty,
    p_initial_qty: input.initialQty ?? 0,
  });

  if (error) return { error: error.message };

  revalidatePath("/products");
  revalidatePath("/");
  return { ok: true };
}

export async function updateProduct(productId: string, input: ProductInput) {
  if (!input.name.trim()) return { error: "Podaj nazwę produktu." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .update({
      name: input.name.trim(),
      icon: input.icon.trim() || "📦",
      unit: input.unit.trim() || "sztuka",
      min_threshold: input.minThreshold,
      critical_threshold: input.criticalThreshold,
      default_restock_qty: input.defaultRestockQty,
    })
    .eq("id", productId);

  if (error) return { error: error.message };

  revalidatePath("/products");
  revalidatePath("/");
  return { ok: true };
}

export async function toggleArchiveProduct(productId: string, archived: boolean) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .update({ is_archived: archived })
    .eq("id", productId);

  if (error) return { error: error.message };

  revalidatePath("/products");
  revalidatePath("/");
  return { ok: true };
}

export async function addToShoppingList(householdId: string, productId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Musisz być zalogowany." };

  const { error } = await supabase
    .from("shopping_list_items")
    .insert({ household_id: householdId, product_id: productId, added_by: user.id });

  // 23505 = unique_violation - the partial unique index means this product
  // is already on the active list, which is not an error from the user's
  // point of view (they just get what they wanted).
  if (error && error.code !== "23505") return { error: error.message };

  revalidatePath("/shopping-list");
  return { ok: true };
}

export async function dismissNotification(notificationId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId);

  if (error) return { error: error.message };

  revalidatePath("/");
  revalidatePath("/podsumowanie");
  return { ok: true };
}

export async function resolveShoppingListItem(itemId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("shopping_list_items")
    .update({ resolved_at: new Date().toISOString() })
    .eq("id", itemId);

  if (error) return { error: error.message };

  revalidatePath("/shopping-list");
  return { ok: true };
}

export async function undoLastOperation(productId: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("undo_last_stock_operation", {
    p_product_id: productId,
  });

  if (error) return { error: error.message };

  revalidatePath("/");
  revalidatePath("/history");
  return { ok: true };
}
