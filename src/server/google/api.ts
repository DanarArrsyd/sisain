import { setTimeout as delay } from "node:timers/promises";

export class GoogleApiError extends Error {
  override name = "GoogleApiError";
  readonly status: number;
  constructor(status: number) {
    super(`Google menjawab ${status}`);
    this.status = status;
  }
}
export class GoogleDisconnectedError extends Error {
  override name = "GoogleDisconnectedError";
}

type Client = { id: string; secret: string };

export async function requestAccessToken(tokenUrl: string, client: Client, refreshToken: string): Promise<string> {
  const response = await fetch(tokenUrl, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: client.id,
      client_secret: client.secret,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const body = (await response.json().catch(() => ({}))) as { access_token?: unknown; error?: unknown };
  if (body.error === "invalid_grant") throw new GoogleDisconnectedError();
  if (!response.ok || typeof body.access_token !== "string") throw new GoogleApiError(response.status);
  return body.access_token;
}

/** Token yang sudah tidak berlaku dianggap berhasil, karena izinnya memang sudah tidak ada. */
export async function revokeToken(revokeUrl: string, refreshToken: string): Promise<void> {
  const response = await fetch(revokeUrl, {
    method: "POST",
    body: new URLSearchParams({ token: refreshToken }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (response.ok) return;
  const { error } = (await response.json().catch(() => ({}))) as { error?: unknown };
  if (error !== "invalid_token") throw new GoogleApiError(response.status);
}

const MAX_ATTEMPTS = 3;

/** Hanya 429 yang dicoba ulang, karena saat itu Google pasti belum mengerjakan permintaannya. */
export async function callGoogle<T>(
  url: string,
  accessToken: string,
  body?: object,
  { method = body ? "POST" : "GET", baseDelay = 1_000 }: { method?: "GET" | "POST" | "PATCH"; baseDelay?: number } = {},
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, {
      method,
      headers: { authorization: `Bearer ${accessToken}`, ...(body && { "content-type": "application/json" }) },
      body: body && JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    if (response.ok) return (await response.json()) as T;
    if (response.status !== 429 || attempt === MAX_ATTEMPTS) throw new GoogleApiError(response.status);
    await delay(baseDelay * 2 ** (attempt - 1) + Math.random() * baseDelay);
  }
}
