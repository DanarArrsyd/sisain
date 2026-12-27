import "server-only";
import type { SessionUser } from "@/server/auth/session";
import { createAdminClient } from "@/server/admin-client";
import { googleClient, tokenEncryptionKey } from "@/server/env";
import type { SetupStep } from "@/server/sheet/setup-step";
import { GoogleDisconnectedError, requestAccessToken, revokeToken } from "./api";
import { currentEndpoints } from "./endpoints";
import { decryptToken, encryptToken } from "./token-crypto";

const KEY_VERSION = 1;
// Lebih lama dari satu langkah terlama, supaya kunci tidak lepas saat Google masih bekerja.
const LOCK_MS = 120_000;

export type Connection = { step: SetupStep; folderId: string | null; spreadsheetId: string | null };

const connections = () => createAdminClient().from("google_connections");

type Row = { setup_step: SetupStep; folder_id: string | null; spreadsheet_id: string | null };
const COLUMNS = "setup_step, folder_id, spreadsheet_id";
const toConnection = (row: Row): Connection => ({
  step: row.setup_step,
  folderId: row.folder_id,
  spreadsheetId: row.spreadsheet_id,
});

export async function getConnection(user: SessionUser): Promise<Connection | null> {
  const { data, error } = await connections()
    .select(COLUMNS)
    .eq("user_id", user.id)
    .eq("status", "connected")
    .maybeSingle<Row>();
  if (error) throw new Error(`Koneksi Google tidak bisa dibaca: ${error.code}`);
  return data && toConnection(data);
}

/** ID folder, spreadsheet, dan langkah sengaja tidak ditulis, supaya tetap ada saat menghubungkan ulang. */
export async function saveConnection(user: SessionUser, googleSub: string, refreshToken: string): Promise<void> {
  const { error } = await connections().upsert({
    user_id: user.id,
    google_sub: googleSub,
    refresh_token_encrypted: encryptToken(refreshToken, tokenEncryptionKey(), user.id),
    key_version: KEY_VERSION,
    status: "connected",
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(`Koneksi Google tidak bisa disimpan: ${error.code}`);
}

/** Koneksi yang pernah ada, tetapi izinnya dicabut dari sisi Google. */
export async function isInterrupted(user: SessionUser): Promise<boolean> {
  const { data, error } = await connections().select("status").eq("user_id", user.id).maybeSingle<{ status: string }>();
  if (error) throw new Error(`Koneksi Google tidak bisa dibaca: ${error.code}`);
  return data?.status === "disconnected";
}

async function readRefreshToken(user: SessionUser): Promise<string | null> {
  const { data, error } = await connections()
    .select("refresh_token_encrypted")
    .eq("user_id", user.id)
    .maybeSingle<{ refresh_token_encrypted: string }>();
  if (error) throw new Error(`Token Google tidak bisa dibaca: ${error.code}`);
  return data && decryptToken(data.refresh_token_encrypted, tokenEncryptionKey(), user.id);
}

/** Izin dicabut di Google dulu. Kalau itu gagal, token tetap disimpan supaya bisa dicoba lagi. */
export async function disconnect(user: SessionUser): Promise<void> {
  const refreshToken = await readRefreshToken(user);
  if (!refreshToken) return;
  await revokeToken(currentEndpoints().revoke, refreshToken);
  const { error } = await connections().delete().eq("user_id", user.id);
  if (error) throw new Error(`Koneksi Google tidak bisa dihapus: ${error.code}`);
}

async function update(user: SessionUser, values: object): Promise<void> {
  const { error } = await connections()
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq("user_id", user.id);
  if (error) throw new Error(`Koneksi Google tidak bisa diubah: ${error.code}`);
}

/** Satu-satunya jalan ke Google Drive dan Sheet pengguna. */
export async function getAccessToken(user: SessionUser): Promise<string> {
  const refreshToken = await readRefreshToken(user);
  if (!refreshToken) throw new GoogleDisconnectedError();
  try {
    return await requestAccessToken(currentEndpoints().token, googleClient(), refreshToken);
  } catch (cause) {
    if (cause instanceof GoogleDisconnectedError) await update(user, { status: "disconnected" });
    throw cause;
  }
}

export type SheetLock = {
  connection: Connection;
  complete: (values: { next: SetupStep; folderId?: string | null; spreadsheetId?: string | null }) => Promise<void>;
  release: () => Promise<void>;
};

/** Mengunci lewat satu UPDATE, jadi dari dua permintaan bersamaan hanya satu yang dapat. */
export async function lockSheet(user: SessionUser): Promise<SheetLock | null> {
  const now = new Date();
  const lockedUntil = new Date(now.getTime() + LOCK_MS).toISOString();
  const { data, error } = await connections()
    .update({ setup_locked_until: lockedUntil })
    .eq("user_id", user.id)
    .eq("status", "connected")
    .or(`setup_locked_until.is.null,setup_locked_until.lt.${now.toISOString()}`)
    .select(COLUMNS)
    .maybeSingle<Row>();
  if (error) throw new Error(`Sheet tidak bisa dikunci: ${error.code}`);
  if (!data) return null;

  return {
    connection: toConnection(data),
    complete: ({ next, folderId, spreadsheetId }) =>
      update(user, {
        setup_step: next,
        ...(folderId !== undefined && { folder_id: folderId }),
        ...(spreadsheetId !== undefined && { spreadsheet_id: spreadsheetId }),
      }),
    async release() {
      await connections()
        .update({ setup_locked_until: null })
        .eq("user_id", user.id)
        .eq("setup_locked_until", lockedUntil);
    },
  };
}
