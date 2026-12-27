import { NextResponse, type NextRequest } from "next/server";
import { getLoginGoogleSub, getSessionUser } from "@/server/auth/session";
import { googleClient } from "@/server/env";
import type { DriveResult } from "@/server/google/drive-result";
import { saveConnection } from "@/server/google/connection";
import { currentEndpoints } from "@/server/google/endpoints";
import { CALLBACK_PATH, FLOW_COOKIE, flowCookieOptions } from "@/server/google/flow-cookie";
import { exchangeCode } from "@/server/google/oauth";

async function connect(request: NextRequest): Promise<DriveResult | "berhasil"> {
  const { origin, searchParams } = request.nextUrl;
  const [state, verifier] = (request.cookies.get(FLOW_COOKIE)?.value ?? "").split(".");
  if (!state || !verifier || searchParams.get("state") !== state) return "gagal";
  if (searchParams.get("error") === "access_denied") return "batal";

  const code = searchParams.get("code");
  const user = await getSessionUser();
  if (!code || !user) return "gagal";

  const [grant, loginSub] = await Promise.all([
    exchangeCode(currentEndpoints(), googleClient(), { code, verifier, redirectUri: `${origin}${CALLBACK_PATH}` }),
    getLoginGoogleSub(),
  ]);
  if (!grant || !loginSub) return "gagal";
  if (grant.sub !== loginSub) return "akun-beda";
  if (!grant.hasDriveScope) return "tanpa-izin";

  await saveConnection(user, grant.sub, grant.refreshToken);
  return "berhasil";
}

export async function GET(request: NextRequest) {
  const result = await connect(request).catch((error: unknown) => {
    // Hanya jenis error. Isinya bisa memuat kode atau token.
    console.error("Menghubungkan Google Drive gagal:", error instanceof Error ? error.name : "tidak dikenal");
    return "gagal" as const;
  });

  const query = result === "berhasil" ? "" : `?drive=${result}`;
  const response = NextResponse.redirect(`${request.nextUrl.origin}/app${query}`);
  response.cookies.set(FLOW_COOKIE, "", { ...flowCookieOptions, maxAge: 0 });
  return response;
}
