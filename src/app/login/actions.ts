"use server";
import { redirect } from "next/navigation";
import { serverSupabase } from "@/lib/supabase/server";
import { appOrigin, hasSupabaseConfig } from "@/lib/config";
export async function signIn() {
  if (!hasSupabaseConfig()) redirect("/login?error=configuration");
  const client = await serverSupabase();
  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: appOrigin() + "/auth/callback",
      scopes: "openid email profile",
    },
  });
  if (error || !data.url) redirect("/login?error=sign_in");
  redirect(data.url);
}
