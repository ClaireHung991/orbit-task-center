import { NextResponse } from "next/server";
import { appOrigin, hasSupabaseConfig } from "@/lib/config";
import { serverSupabase } from "@/lib/supabase/server";
export async function POST(request: Request) {
  if (request.headers.get("origin") !== appOrigin())
    return new Response("Forbidden", { status: 403 });
  if (hasSupabaseConfig()) await (await serverSupabase()).auth.signOut();
  return NextResponse.redirect(appOrigin() + "/login", 303);
}
