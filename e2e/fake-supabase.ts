import { createHash, createHmac, randomUUID } from "node:crypto";
import { createServer } from "node:http";

// Pengganti Supabase dan OAuth Google untuk test. Tidak memakai akun atau project asli.
const codes = new Map<string, { email: string; challenge: string }>();
const users = new Map<string, { id: string; email: string; identities: object[] }>();

const connections = new Map<string, Record<string, unknown>>();
const googleCodes = new Map<string, { sub: string; scope: string; challenge: string; redirectUri: string }>();

type DriveFile = { id: string; owner: string; name: string; mimeType: string; appProperties: { sisain: string }; parents?: string[]; sheets: number[]; batches: number; tables: Record<string, unknown[][]> };
const files = new Map<string, DriveFile>();
const failedOnce = new Set<string>();
const trashed = new Set<string>();
const revoked = new Set<string>();
const zones = new Map<string, string>();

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
    if (form.get("grant_type") === "refresh_token") {
      const owner = (form.get("refresh_token") ?? "").replace("refresh-", "");
      if (owner.includes("dicabut") || revoked.has(owner)) return json(400, { error: "invalid_grant" });
      return json(200, { access_token: `akses-${owner}` });
    }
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

  // Keadaan Google ditentukan oleh isi email akun test.
  const owner = (req.headers.authorization ?? "").replace("Bearer akses-", "");
  const failOnce = (kind: string) => {
    if (!owner.includes(kind) || failedOnce.has(`${kind}-${owner}`)) return false;
    failedOnce.add(`${kind}-${owner}`);
    return true;
  };

  if (url.pathname === "/google/files") {
    return json(200, [...files.values()].filter((file) => file.owner === `sub-${url.searchParams.get("email")}`));
  }

  // Mengubah Drive dari luar app, seperti yang dilakukan pengguna di drive.google.com.
  if (url.pathname === "/google/change") {
    const email = `sub-${url.searchParams.get("email")}`;
    const change = url.searchParams.get("change");
    const own = [...files.values()].filter((file) => file.owner === email);
    const id = own.find(({ appProperties }) => appProperties.sisain === (change === "trash-folder" ? "folder" : "keuangan"))?.id ?? "";
    if (change === "revoke") revoked.add(email);
    else if (change === "delete") files.delete(id);
    else trashed.add(id);
    return json(200, {});
  }
  // Mengisi tab seperti pengguna yang mengetik langsung di Google Sheet.
  if (url.pathname === "/google/table") {
    const file = [...files.values()].find((entry) => entry.owner === `sub-${url.searchParams.get("email")}` && entry.appProperties.sisain === "keuangan");
    file!.tables[url.searchParams.get("tab")!] = JSON.parse(raw);
    return json(200, {});
  }
  if (url.pathname === "/google/revoke") {
    const revokedOwner = (new URLSearchParams(raw).get("token") ?? "").replace("refresh-", "");
    if (revokedOwner.includes("macet") && !failedOnce.has(revokedOwner)) {
      failedOnce.add(revokedOwner);
      return json(503, {});
    }
    revoked.add(revokedOwner);
    return json(200, {});
  }

  const single = /^\/google\/drive\/files\/([\w-]+)$/.exec(url.pathname);
  if (single) {
    const file = files.get(single[1]!);
    if (!file || file.owner !== owner) return json(404, {});
    if (req.method === "PATCH" && JSON.parse(raw).trashed === false) trashed.delete(file.id);
    const explicitlyTrashed = trashed.has(file.id);
    // Status "ikut masuk Sampah" sengaja tidak diperbarui, seperti Drive asli di detik-detik pertama.
    return json(200, { name: file.name, parents: file.parents, trashed: explicitlyTrashed, explicitlyTrashed });
  }

  if (url.pathname === "/google/drive/files") {
    await new Promise((resolve) => setTimeout(resolve, 150));
    if (req.method === "GET") {
      const marker = /value='(\w+)'/.exec(url.searchParams.get("q") ?? "")?.[1];
      return json(200, { files: [...files.values()].filter((file) => file.owner === owner && file.appProperties.sisain === marker && !trashed.has(file.id)) });
    }
    const file: DriveFile = { ...JSON.parse(raw), id: randomUUID(), owner, sheets: [0], batches: 0, tables: {
      Transaksi: [["id", "tanggal", "jenis", "nominal", "akun_asal", "akun_tujuan", "kategori", "metode", "jam", "kaitan", "grup", "mulai_periode", "catatan", "cek"]],
      Kategori: [["nama", "arah", "budget"], ["Makan", "keluar"], ["Transport", "keluar"], ["Jualan", "masuk"]],
      Akun: [["nama", "tipe", "saldo_awal", "tanggal_saldo_awal", "ikut_dihitung"]],
      // Masih skema versi 1, supaya migrasinya ikut diuji.
      Tagihan: [["id", "nama", "nominal", "tanggal_jatuh_tempo", "aktif"]],
      _meta: [["kunci", "nilai"], ["versi_skema", "1"]],
    } };
    files.set(file.id, file);
    // Filenya sudah jadi, tetapi jawabannya tidak sampai ke app.
    if (file.appProperties.sisain === "keuangan" && failOnce("putus")) return json(500, {});
    return json(200, { id: file.id });
  }

  const sheet = /^\/google\/sheets\/spreadsheets\/([\w-]+)(:batchUpdate|\/values:batchGet)?$/.exec(url.pathname);
  if (sheet) {
    const file = files.get(sheet[1]!);
    if (!file || file.owner !== owner) return json(404, {});
    if (!sheet[2] && url.searchParams.get("fields")?.includes("title")) return json(200, { sheets: Object.keys(file.tables).map((title) => ({ properties: { title } })) });
    if (!sheet[2]) return json(200, { sheets: file.sheets.map((sheetId) => ({ properties: { sheetId } })) });
    if (sheet[2] === "/values:batchGet") {
      if (owner.includes("lambat")) await new Promise((resolve) => setTimeout(resolve, 1_500));
      const titles = url.searchParams.getAll("ranges").map((range) => /'(.+)'/.exec(range)![1]!);
      if (titles.some((title) => !file.tables[title])) return json(400, {});
      return json(200, { valueRanges: titles.map((title) => ({ values: file.tables[title] })) });
    }
    if (failOnce("gagal")) return json(503, {});
    const { requests } = JSON.parse(raw) as { requests: { updateCells?: { start: { sheetId: number; rowIndex: number; columnIndex: number }; rows: { values: { userEnteredValue?: object }[] }[] }; appendCells?: { sheetId: number; rows: { values: { userEnteredValue?: object }[] }[] }; addSheet?: { properties: { sheetId: number } }; deleteSheet?: { sheetId: number }; deleteDimension?: { range: { sheetId: number; startIndex: number; endIndex: number } } }[] };
    // Mengubah atau menghapus baris yang sudah ada. Pengisian kolom id dan cek tidak termasuk.
    const touchesRows = requests.some(({ updateCells, deleteDimension }) => deleteDimension || (updateCells?.start.sheetId === 2 && ![0, 13].includes(updateCells.start.columnIndex)));
    // Pengguna menyortir Sheet tepat di antara pembacaan dan penulisan.
    if (touchesRows && failOnce("geser")) file.tables.Transaksi = [file.tables.Transaksi![0]!, ...file.tables.Transaksi!.slice(1).reverse()];
    const savesEntry = requests.some(({ appendCells }) => appendCells?.sheetId === 2 || appendCells?.sheetId === 5) || touchesRows;
    if (savesEntry && failOnce("tolak")) return json(503, {});
    for (const { addSheet, deleteSheet, appendCells, updateCells, deleteDimension } of requests) {
      if (updateCells?.start.sheetId === 2 && updateCells.start.rowIndex > 0) {
        const { rowIndex, columnIndex } = updateCells.start;
        const [cell] = updateCells.rows[0]!.values;
        file.tables.Transaksi![rowIndex]![columnIndex] = cell?.userEnteredValue ? Object.values(cell.userEnteredValue)[0] : "";
      }
      if (updateCells?.start.sheetId === 5) {
        const { rowIndex, columnIndex } = updateCells.start;
        const row = file.tables.Tagihan![rowIndex]!;
        updateCells.rows[0]!.values.forEach((cell, index) => {
          while (row.length < columnIndex + index) row.push("");
          row[columnIndex + index] = cell.userEnteredValue ? Object.values(cell.userEnteredValue)[0] : "";
        });
      }
      if (updateCells?.start.sheetId === 10) {
        const { rowIndex, columnIndex } = updateCells.start;
        file.tables._meta![rowIndex]![columnIndex] = Object.values(updateCells.rows[0]!.values[0]!.userEnteredValue!)[0];
      }
      if (deleteDimension) file.tables.Transaksi!.splice(deleteDimension.range.startIndex, deleteDimension.range.endIndex - deleteDimension.range.startIndex);
      if (appendCells) {
        const rows = appendCells.rows.map(({ values }) => values.map(({ userEnteredValue }) => (userEnteredValue ? Object.values(userEnteredValue)[0] : "")));
        file.tables[{ 2: "Transaksi", 3: "Akun", 4: "Kategori", 5: "Tagihan" }[appendCells.sheetId] ?? "_meta"]!.push(...rows);
      }
      if (addSheet) {
        if (file.sheets.includes(addSheet.properties.sheetId)) return json(400, {});
        file.sheets.push(addSheet.properties.sheetId);
      }
      if (deleteSheet) file.sheets = file.sheets.filter((id) => id !== deleteSheet.sheetId);
    }
    file.batches++;
    // Saldonya sudah tertulis, tetapi jawabannya tidak sampai ke app.
    if (requests.some(({ appendCells }) => appendCells) && failOnce("hilang")) return json(500, {});
    if (savesEntry && failOnce("telan")) return json(500, {});
    if (requests.some(({ appendCells }) => appendCells?.sheetId === 3) && file.tables.Akun!.length > 3 && failOnce("lenyap")) return json(500, {});
    return json(200, {});
  }

  if (url.pathname === "/rest/v1/google_connections") {
    if (req.headers.apikey !== "test-secret") return json(401, { code: "42501", message: "ditolak" });
    if (req.method === "DELETE") {
      connections.delete((url.searchParams.get("user_id") ?? "").replace("eq.", ""));
      res.writeHead(204);
      return res.end();
    }
    if (req.method === "POST") {
      const row = JSON.parse(raw);
      revoked.delete(row.google_sub);
      connections.set(row.user_id, { setup_step: "folder", folder_id: null, spreadsheet_id: null, setup_locked_until: null, ...connections.get(row.user_id), ...row });
      res.writeHead(201);
      return res.end();
    }
    const row = connections.get((url.searchParams.get("user_id") ?? "").replace("eq.", ""));
    const equals = (name: string) => !url.searchParams.has(name) || `eq.${row?.[name]}` === url.searchParams.get(name);
    const lockedUntil = row?.setup_locked_until as string | null | undefined;
    const free = !url.searchParams.has("or") || !lockedUntil || Date.parse(lockedUntil) < Date.now();
    const match = row && equals("status") && equals("setup_locked_until") && free;
    if (match && req.method === "PATCH") Object.assign(row, JSON.parse(raw));
    return json(200, match ? [row] : []);
  }

  if (url.pathname === "/rest/v1/profiles" && req.method === "PATCH") {
    if (req.headers.apikey !== "test-secret") return json(401, { code: "42501", message: "ditolak" });
    zones.set((url.searchParams.get("id") ?? "").replace("eq.", ""), JSON.parse(raw).time_zone);
    res.writeHead(204);
    return res.end();
  }
  if (url.pathname === "/rest/v1/profiles") {
    const user = users.get((req.headers.authorization ?? "").replace("Bearer ", ""));
    return user ? json(200, { name: "Danar Arrasyid", time_zone: zones.get(user.id) ?? "Asia/Jakarta" }) : json(406, { code: "PGRST116" });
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
