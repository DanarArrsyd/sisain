import { NextResponse, type NextRequest } from "next/server";
import { createSessionClient } from "@/server/auth/client";

export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createSessionClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/app`);
  }

  const status = searchParams.get("error") === "access_denied" ? "batal" : "gagal";
  return NextResponse.redirect(`${origin}/app?masuk=${status}`);
}
