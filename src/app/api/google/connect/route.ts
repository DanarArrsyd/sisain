import { NextResponse, type NextRequest } from "next/server";
import { isSameOrigin } from "@/server/auth/same-origin";
import { getSessionUser } from "@/server/auth/session";
import { googleClient } from "@/server/env";
import { currentEndpoints } from "@/server/google/endpoints";
import { CALLBACK_PATH, FLOW_COOKIE, flowCookieOptions } from "@/server/google/flow-cookie";
import { authorizeUrl, createFlow } from "@/server/google/oauth";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request.headers)) return new NextResponse(null, { status: 403 });

  const { origin } = request.nextUrl;
  const user = await getSessionUser();
  if (!user) return NextResponse.redirect(`${origin}/app`, 303);

  const { state, verifier } = createFlow();
  const url = authorizeUrl(currentEndpoints(), {
    clientId: googleClient().id,
    redirectUri: `${origin}${CALLBACK_PATH}`,
    state,
    verifier,
    email: user.email,
  });

  const response = NextResponse.redirect(url, 303);
  response.cookies.set(FLOW_COOKIE, `${state}.${verifier}`, flowCookieOptions);
  return response;
}
