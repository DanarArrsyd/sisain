import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { FORM_OWNER_HEADER, type SaveReply } from "@/domain/ledger-reply";
import { isSameOrigin } from "@/server/auth/same-origin";
import { getSessionUser, type SessionUser } from "@/server/auth/session";
import { GoogleApiError, GoogleDisconnectedError } from "@/server/google/api";

const headers = { "cache-control": "private, no-store" };
export const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers });

export const saveReply = (user: SessionUser, result: SaveReply<string>) =>
  reply({ ...result, userId: user.id }, "invalid" in result ? 422 : "error" in result || result.state === "mismatch" ? 409 : 200);

/** Pemeriksaan yang sama untuk semua route yang mengubah data: asal permintaan, sesi, pemilik form, lalu kegagalan Google. */
export function actionRoute(label: string, run: (user: SessionUser, request: NextRequest) => Promise<NextResponse>) {
  return async function POST(request: NextRequest) {
    if (!isSameOrigin(request.headers)) return new NextResponse(null, { status: 403 });
    const user = await getSessionUser();
    if (!user) return new NextResponse(null, { status: 401, headers });
    // Hanya syarat, bukan izin. Akses tetap dari sesi. Tanpa ini, tab lama bisa mengubah data akun yang baru masuk.
    if (request.headers.get(FORM_OWNER_HEADER) !== user.id) return reply({ error: "other-user", userId: user.id }, 409);
    // Jawaban gagal juga menyebut pemiliknya, supaya tab lama tahu sesinya sudah berganti.
    try {
      return await run(user, request);
    } catch (error) {
      if (error instanceof GoogleDisconnectedError) return reply({ error: "disconnected", userId: user.id }, 409);
      // Hanya jenis dan status. Isi permintaan dan jawaban Google tidak dicatat.
      console.error(`${label} gagal:`, error instanceof GoogleApiError ? error.status : error instanceof Error ? error.name : "tidak dikenal");
      return reply({ error: "google", userId: user.id }, 502);
    }
  };
}
