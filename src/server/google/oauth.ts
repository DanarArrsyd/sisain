import { createHash, randomBytes } from "node:crypto";

export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";

type Client = { id: string; secret: string };
type Endpoints = { authorize: string; token: string };

export const googleEndpoints: Endpoints = {
  authorize: "https://accounts.google.com/o/oauth2/v2/auth",
  token: "https://oauth2.googleapis.com/token",
};

export function createFlow() {
  return { state: randomBytes(32).toString("base64url"), verifier: randomBytes(32).toString("base64url") };
}

export function authorizeUrl(
  endpoints: Endpoints,
  options: { clientId: string; redirectUri: string; state: string; verifier: string; email: string },
): string {
  const url = new URL(endpoints.authorize);
  url.search = new URLSearchParams({
    client_id: options.clientId,
    redirect_uri: options.redirectUri,
    response_type: "code",
    scope: `openid email ${DRIVE_SCOPE}`,
    access_type: "offline",
    // Tanpa consent, Google tidak mengirim refresh token lagi saat menghubungkan ulang.
    prompt: "consent",
    login_hint: options.email,
    state: options.state,
    code_challenge: createHash("sha256").update(options.verifier).digest("base64url"),
    code_challenge_method: "S256",
  }).toString();
  return url.href;
}

export type Grant = { sub: string; refreshToken: string; hasDriveScope: boolean };

export async function exchangeCode(
  endpoints: Endpoints,
  client: Client,
  options: { code: string; verifier: string; redirectUri: string },
): Promise<Grant | null> {
  const response = await fetch(endpoints.token, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code: options.code,
      code_verifier: options.verifier,
      redirect_uri: options.redirectUri,
      client_id: client.id,
      client_secret: client.secret,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) return null;
  return readGrant(await response.json(), client.id);
}

/** id_token diterima langsung dari Google lewat HTTPS, jadi cukup klaimnya yang diperiksa. */
export function readGrant(body: unknown, clientId: string, now = Date.now()): Grant | null {
  const { id_token: idToken, refresh_token: refreshToken, scope } = (body ?? {}) as Record<string, unknown>;
  if (typeof idToken !== "string" || typeof refreshToken !== "string" || typeof scope !== "string") return null;

  let claims: Record<string, unknown>;
  try {
    claims = JSON.parse(Buffer.from(idToken.split(".")[1] ?? "", "base64url").toString("utf8"));
  } catch {
    return null;
  }

  const validIssuer = claims.iss === "https://accounts.google.com" || claims.iss === "accounts.google.com";
  const alive = typeof claims.exp === "number" && claims.exp * 1000 > now;
  if (!validIssuer || claims.aud !== clientId || !alive || typeof claims.sub !== "string") return null;

  return { sub: claims.sub, refreshToken, hasDriveScope: scope.split(" ").includes(DRIVE_SCOPE) };
}
