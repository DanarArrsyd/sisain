import { NextResponse, type NextRequest } from "next/server";
import { createSessionClient } from "@/server/auth/client";
import { isSameOrigin } from "@/server/auth/same-origin";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request.headers)) return new NextResponse(null, { status: 403 });

  const { origin } = request.nextUrl;
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback`,
      skipBrowserRedirect: true,
      queryParams: { prompt: "select_account" },
    },
  });

  return NextResponse.redirect(error ? `${origin}/app?masuk=gagal` : data.url, 303);
}
