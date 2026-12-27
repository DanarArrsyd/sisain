import "server-only";
import { getProfile, type SessionUser } from "@/server/auth/session";
import { GoogleApiError, callGoogle } from "@/server/google/api";
import { getAccessToken, lockSheet } from "@/server/google/connection";
import { currentEndpoints } from "@/server/google/endpoints";
import { DASHBOARD, tabs } from "./schema";
import type { SetupStep } from "./setup-step";
import { spreadsheetName } from "./spreadsheet-name";
import { dashboardRequests, dataTabsRequests } from "./template";

const FOLDER = { marker: "folder", mimeType: "application/vnd.google-apps.folder" };
const FILE = { marker: "keuangan", mimeType: "application/vnd.google-apps.spreadsheet" };

/** Mencari penandanya dulu, karena file bisa sudah jadi walaupun jawaban Google tidak sampai. */
async function findOrCreate(token: string, kind: typeof FOLDER, name: string, parent?: string): Promise<string> {
  const { drive } = currentEndpoints();
  const search = new URLSearchParams({
    q: `appProperties has { key='sisain' and value='${kind.marker}' } and mimeType='${kind.mimeType}' and trashed=false`,
    orderBy: "createdTime",
    pageSize: "1",
    fields: "files(id)",
  });
  const { files } = await callGoogle<{ files?: { id: string }[] }>(`${drive}/files?${search}`, token);
  if (files?.[0]) return files[0].id;

  const created = await callGoogle<{ id: string }>(`${drive}/files?fields=id`, token, {
    name,
    mimeType: kind.mimeType,
    appProperties: { sisain: kind.marker },
    ...(parent && { parents: [parent] }),
  });
  return created.id;
}

type SheetInfo = { sheets: { properties: { sheetId: number } }[] };

/** Satu batch berhasil atau gagal bersama, jadi satu tab penanda cukup untuk tahu batch itu sudah jalan. */
async function applyOnce(token: string, spreadsheetId: string, markerId: number, requests: (defaultId: number) => object[]) {
  const url = `${currentEndpoints().sheets}/spreadsheets/${spreadsheetId}`;
  const { sheets } = await callGoogle<SheetInfo>(`${url}?fields=sheets.properties.sheetId`, token);
  const ids = sheets.map(({ properties }) => properties.sheetId);
  if (ids.includes(markerId)) return;
  await callGoogle(`${url}:batchUpdate`, token, { requests: requests(ids[0] ?? 0) });
}

/** Mengerjakan satu langkah, lalu mengembalikan langkah berikutnya. Null berarti permintaan lain sedang bekerja. */
export async function runNextSetupStep(user: SessionUser): Promise<SetupStep | null> {
  const lock = await lockSheet(user);
  if (!lock) return null;

  try {
    const { step, folderId, spreadsheetId } = lock.connection;
    if (step === "done") return "done";
    const token = await getAccessToken(user);

    if (step === "folder" || !folderId) {
      await lock.complete({ next: "file", folderId: await findOrCreate(token, FOLDER, "Sisain") });
      return "file";
    }
    if (step === "file" || !spreadsheetId) {
      const { name } = await getProfile(user);
      await lock.complete({ next: "tabs", spreadsheetId: await findOrCreate(token, FILE, spreadsheetName(name), folderId) });
      return "tabs";
    }
    if (step === "tabs") {
      const { timeZone } = await getProfile(user);
      await applyOnce(token, spreadsheetId, tabs.meta.sheetId, (defaultId) => dataTabsRequests(defaultId, timeZone));
      await lock.complete({ next: "dashboard" });
      return "dashboard";
    }
    await applyOnce(token, spreadsheetId, DASHBOARD.sheetId, dashboardRequests);
    await lock.complete({ next: "done" });
    return "done";
  } catch (error) {
    // Folder atau file yang baru dibuat sudah dihapus lagi. Isinya masih kosong, jadi aman diulang dari awal.
    if (error instanceof GoogleApiError && error.status === 404) {
      await lock.complete({ next: "folder", folderId: null, spreadsheetId: null });
      return "folder";
    }
    throw error;
  } finally {
    await lock.release();
  }
}
