import { NextResponse, type NextRequest } from "next/server";
import { isSameOrigin } from "@/server/auth/same-origin";
import { getSessionUser } from "@/server/auth/session";
import { GoogleApiError, GoogleDisconnectedError } from "@/server/google/api";
import { saveInitialBalance } from "@/server/sheet/initial-balance";

const headers = { "cache-control": "private, no-store" };
const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers });

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request.headers)) return new NextResponse(null, { status: 403 });
  const user = await getSessionUser();
  if (!user) return new NextResponse(null, { status: 401, headers });

  try {
    const result = await saveInitialBalance(user, await request.json().catch(() => null));
    if (result === "saved") return reply({ saved: true });
    if (typeof result === "object") return reply(result, 422);
    return reply({ error: result }, 409);
  } catch (error) {
    if (error instanceof GoogleDisconnectedError) return reply({ error: "not-ready" }, 409);
    // Hanya jenis dan status. Nominal dan jawaban Google tidak dicatat.
    console.error("Menyimpan saldo awal gagal:", error instanceof GoogleApiError ? error.status : error instanceof Error ? error.name : "tidak dikenal");
    return reply({ error: "google" }, 502);
  }
}
