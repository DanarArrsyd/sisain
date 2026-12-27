import { NextResponse, type NextRequest } from "next/server";
import { isSameOrigin } from "@/server/auth/same-origin";
import { getSessionUser } from "@/server/auth/session";
import { getConnection } from "@/server/google/connection";
import { GoogleApiError, GoogleDisconnectedError } from "@/server/google/api";
import { runNextSetupStep } from "@/server/sheet/setup";
import type { SetupError } from "@/server/sheet/setup-step";

const headers = { "cache-control": "private, no-store" };
const fail = (error: SetupError, status: number) => NextResponse.json({ error }, { status, headers });

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request.headers)) return new NextResponse(null, { status: 403 });
  const user = await getSessionUser();
  if (!user) return new NextResponse(null, { status: 401, headers });

  try {
    const next = await runNextSetupStep(user);
    if (next) return NextResponse.json({ next }, { headers });
    return (await getConnection(user)) ? fail("busy", 409) : fail("disconnected", 409);
  } catch (error) {
    if (error instanceof GoogleDisconnectedError) return fail("disconnected", 409);
    // Hanya jenis dan status. Isi jawaban Google tidak dicatat.
    console.error("Langkah pembuatan Sheet gagal:", error instanceof GoogleApiError ? error.status : error instanceof Error ? error.name : "tidak dikenal");
    return fail("google", 502);
  }
}
