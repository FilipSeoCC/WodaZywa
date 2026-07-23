import { SupabaseClient } from "@supabase/supabase-js";

export async function getCurrentHouseholdId(supabase: SupabaseClient, userId: string) {
  const { data } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", userId)
    .order("joined_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  return data?.household_id as string | undefined;
}
