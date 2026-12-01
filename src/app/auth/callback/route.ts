import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/supabase/server";
import { getOwner } from "@/lib/auth";
import { appOrigin, hasSupabaseConfig } from "@/lib/config";
export async function GET(request: Request) {
  const origin = appOrigin();
  const code = new URL(request.url).searchParams.get("code");
  if (code && hasSupabaseConfig()) {
    const client = await serverSupabase();
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error && (await getOwner())) return NextResponse.redirect(origin);
    await client.auth.signOut();
  }
  return NextResponse.redirect(origin + "/login?error=access_denied");
}
