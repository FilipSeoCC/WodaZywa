import { SupabaseClient } from "@supabase/supabase-js";

// The app only ever shows one household per user at a time (no switcher yet),
// so "current" = most recently joined. That way, joining a different
// household (e.g. a partner's, after accidentally creating two separate ones)
// actually takes effect instead of being silently shadowed by whichever
// household was created first.
export async function getCurrentHouseholdId(supabase: SupabaseClient, userId: string) {
  const { data } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", userId)
    .order("joined_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return data?.household_id as string | undefined;
}
