import "server-only";
import type { SessionUser } from "@/server/auth/session";
import { GoogleApiError, callGoogle } from "@/server/google/api";
import { getAccessToken, lockSheet, type Connection } from "@/server/google/connection";
import { currentEndpoints } from "@/server/google/endpoints";
import { fileState, restoreTargets, type DriveFile, type FileState } from "./file-state";

const fileUrl = (id: string) => `${currentEndpoints().drive}/files/${encodeURIComponent(id)}`;

async function readFile(token: string, id: string | null): Promise<DriveFile | null> {
  if (!id) return null;
  try {
    return await callGoogle<DriveFile>(`${fileUrl(id)}?fields=name,trashed,explicitlyTrashed,parents`, token);
  } catch (error) {
    if (error instanceof GoogleApiError && error.status === 404) return null;
    throw error;
  }
}

async function readBoth(token: string, { spreadsheetId, folderId }: Connection) {
  const [file, folder] = await Promise.all([readFile(token, spreadsheetId), readFile(token, folderId)]);
  return { file, folder };
}

export async function getFileState(token: string, connection: Connection): Promise<{ state: FileState; name?: string }> {
  const { file, folder } = await readBoth(token, connection);
  return { state: fileState(file, folder, connection.folderId), name: file?.name };
}

export type RecoveryResult = "recovered" | "busy" | "changed";

async function recover(
  user: SessionUser,
  run: (token: string, connection: Connection, lock: NonNullable<Awaited<ReturnType<typeof lockSheet>>>) => Promise<boolean>,
): Promise<RecoveryResult> {
  const lock = await lockSheet(user);
  if (!lock) return "busy";
  try {
    if (lock.connection.step !== "done") return "changed";
    return (await run(await getAccessToken(user), lock.connection, lock)) ? "recovered" : "changed";
  } finally {
    await lock.release();
  }
}

export function restoreFile(user: SessionUser): Promise<RecoveryResult> {
  return recover(user, async (token, connection) => {
    const { file, folder } = await readBoth(token, connection);
    if (!file) return false;
    for (const target of restoreTargets(file, folder, connection.folderId)) {
      const id = target === "file" ? connection.spreadsheetId : connection.folderId;
      await callGoogle(`${fileUrl(id!)}?fields=id`, token, { trashed: false }, { method: "PATCH" });
    }
    return true;
  });
}

/** Hanya kalau Drive memastikan file lama tidak ada, supaya Sheet yang masih utuh tidak pernah ditinggalkan. */
export function startOver(user: SessionUser): Promise<RecoveryResult> {
  return recover(user, async (token, connection, lock) => {
    if ((await getFileState(token, connection)).state !== "missing") return false;
    await lock.complete({ next: "folder", folderId: null, spreadsheetId: null });
    return true;
  });
}
