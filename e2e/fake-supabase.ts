import { createHash, createHmac, randomUUID } from "node:crypto";
import { createServer } from "node:http";

// Pengganti Supabase dan OAuth Google untuk test. Tidak memakai akun atau project asli.
const codes = new Map<string, { email: string; challenge: string }>();
const users = new Map<string, { id: string; email: string; identities: object[] }>();

const connections = new Map<string, Record<string, unknown>>();
const googleCodes = new Map<string, { sub: string; scope: string; challenge: string; redirectUri: string }>();

const cookie = (header: string | undefined, name: string) => {
  const value = new RegExp(`(?:^|; )${name}=([^;]+)`).exec(header ?? "")?.[1];
  return value && decodeURIComponent(value);
};
const hash = (value: string) => createHash("sha256").update(value).digest("base64url");
const googleSub = (email: string) => `sub-${email}`;
// ID tetap per email, supaya login ulang memakai baris data yang sama.
const userId = (email: string) => hash(email).slice(0, 8).padEnd(8, "0");

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

function createSession(email: string) {
  const user = {
    id: userId(email),
    email,
    aud: "authenticated",
    role: "authenticated",
    identities: [{ provider: "google", identity_data: { sub: googleSub(email) } }],
  };
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const body = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: user.id, email, aud: user.aud, role: user.role, session_id: randomUUID(), exp: expiresAt })}`;
  const token = `${body}.${createHmac("sha256", "test").update(body).digest("base64url")}`;
  users.set(token, user);
  return { access_token: token, refresh_token: randomUUID(), token_type: "bearer", expires_in: 3600, expires_at: expiresAt, user };
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  const json = (status: number, value: object) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(value));
  };

  if (url.pathname === "/health") return json(200, {});

  if (url.pathname === "/auth/v1/authorize") {
    const back = new URL(url.searchParams.get("redirect_to") ?? "");
    const email = cookie(req.headers.cookie, "login") ?? "a@example.test";
    if (email === "batal") back.searchParams.set("error", "access_denied");
    else {
      const code = randomUUID();
      codes.set(code, { email, challenge: url.searchParams.get("code_challenge") ?? "" });
      back.searchParams.set("code", code);
    }
    res.writeHead(302, { location: back.href });
    return res.end();
  }

  let raw = "";
  for await (const chunk of req) raw += chunk;

  if (url.pathname === "/google/authorize") {
    const back = new URL(url.searchParams.get("redirect_uri") ?? "");
    back.searchParams.set("state", url.searchParams.get("state") ?? "");
    const mode = cookie(req.headers.cookie, "drive");
    if (mode === "batal") back.searchParams.set("error", "access_denied");
    else {
      const code = randomUUID();
      const scope = url.searchParams.get("scope") ?? "";
      googleCodes.set(code, {
        sub: mode === "akun-beda" ? "sub-orang-lain" : googleSub(url.searchParams.get("login_hint") ?? ""),
        scope: mode === "tanpa-izin" ? "openid email" : scope,
        challenge: url.searchParams.get("code_challenge") ?? "",
        redirectUri: url.searchParams.get("redirect_uri") ?? "",
      });
      back.searchParams.set("code", code);
    }
    res.writeHead(302, { location: back.href });
    return res.end();
  }

  if (url.pathname === "/google/token") {
    const form = new URLSearchParams(raw);
    const code = form.get("code") ?? "";
    const entry = googleCodes.get(code);
    googleCodes.delete(code);
    const valid =
      entry &&
      hash(form.get("code_verifier") ?? "") === entry.challenge &&
      form.get("redirect_uri") === entry.redirectUri &&
      form.get("client_secret") === "test-google-secret";
    if (!valid) return json(400, { error: "invalid_grant" });
    const claims = { iss: "https://accounts.google.com", aud: form.get("client_id"), sub: entry.sub, exp: Date.now() / 1000 + 3600 };
    return json(200, {
      access_token: "akses",
      refresh_token: `refresh-${entry.sub}`,
      scope: entry.scope,
      id_token: `${encode({})}.${encode(claims)}.x`,
    });
  }

  if (url.pathname === "/rest/v1/google_connections") {
    if (req.headers.apikey !== "test-secret") return json(401, { code: "42501", message: "ditolak" });
    if (req.method === "POST") {
      const row = JSON.parse(raw);
      connections.set(row.user_id, { ...connections.get(row.user_id), ...row });
      res.writeHead(201);
      return res.end();
    }
    const row = connections.get((url.searchParams.get("user_id") ?? "").replace("eq.", ""));
    return json(200, row ? [row] : []);
  }

  if (url.pathname === "/rest/v1/profiles") {
    const user = users.get((req.headers.authorization ?? "").replace("Bearer ", ""));
    return json(200, user ? [{ name: "Danar Arrasyid" }] : []);
  }

  if (url.pathname === "/auth/v1/token") {
    const { auth_code: code, code_verifier: verifier } = JSON.parse(raw);
    const entry = codes.get(code);
    codes.delete(code);
    const matches = entry && hash(verifier ?? "") === entry.challenge;
    return matches ? json(200, createSession(entry.email)) : json(400, { error_code: "bad_code_verifier", msg: "invalid" });
  }

  const token = (req.headers.authorization ?? "").replace("Bearer ", "");
  if (url.pathname === "/auth/v1/user") {
    const user = users.get(token);
    return user ? json(200, user) : json(403, { error_code: "bad_jwt", msg: "invalid" });
  }
  if (url.pathname === "/auth/v1/logout") {
    users.delete(token);
    res.writeHead(204);
    return res.end();
  }
  return json(404, {});
}).listen(54999, "127.0.0.1");
