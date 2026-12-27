import { createHash, createHmac, randomUUID } from "node:crypto";
import { createServer } from "node:http";

// Pengganti Supabase Auth untuk test. Tidak memakai akun atau project asli.
const codes = new Map<string, { email: string; challenge: string }>();
const users = new Map<string, { id: string; email: string }>();

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

function createSession(email: string) {
  const user = { id: randomUUID(), email, aud: "authenticated", role: "authenticated" };
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const body = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: user.id, email, aud: user.aud, role: user.role, exp: expiresAt })}`;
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
    const email = /login=([^;]+)/.exec(req.headers.cookie ?? "")?.[1] ?? "a@example.test";
    if (email === "batal") back.searchParams.set("error", "access_denied");
    else {
      const code = randomUUID();
      codes.set(code, { email: decodeURIComponent(email), challenge: url.searchParams.get("code_challenge") ?? "" });
      back.searchParams.set("code", code);
    }
    res.writeHead(302, { location: back.href });
    return res.end();
  }

  if (url.pathname === "/auth/v1/token") {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const { auth_code: code, code_verifier: verifier } = JSON.parse(raw);
    const entry = codes.get(code);
    codes.delete(code);
    const matches = entry && createHash("sha256").update(verifier ?? "").digest("base64url") === entry.challenge;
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
