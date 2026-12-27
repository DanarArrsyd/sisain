import { NextResponse, type NextRequest } from "next/server";
import { createSessionClient } from "@/server/auth/client";
import { isSameOrigin } from "@/server/auth/same-origin";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request.headers)) return new NextResponse(null, { status: 403 });

  const supabase = await createSessionClient();
  // Hanya perangkat ini. Bawaan Supabase mengeluarkan pengguna dari semua perangkat.
  await supabase.auth.signOut({ scope: "local" });
  return NextResponse.redirect(`${request.nextUrl.origin}/app`, 303);
}
