import "server-only";
import { serverSupabase } from "./supabase/server";
import { hasSupabaseConfig } from "./config";
export async function getOwner() {
  if (!hasSupabaseConfig()) return null;
  const supabase = await serverSupabase();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (
    error ||
    !user ||
    !user.email_confirmed_at ||
    user.app_metadata.provider !== "google"
  )
    return null;
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, display_name, timezone")
    .eq("id", user.id)
    .single();
  if (profileError || !profile) return null; // RLS verifies bound owner, not email supplied by browser.
  return {
    supabase,
    user,
    profile: profile as { id: string; display_name: string; timezone: string },
  };
}
