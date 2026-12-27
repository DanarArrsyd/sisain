export type DriveFile = { name?: string; trashed?: boolean; explicitlyTrashed?: boolean; parents?: string[] };
export type FileState = "available" | "trashed" | "missing";

const isInside = (file: DriveFile, folderId: string | null) => folderId !== null && (file.parents ?? []).includes(folderId);

/**
 * Null berarti Drive menjawab 404. Untuk file di dalam folder Sisain, status foldernya yang dipercaya,
 * karena status file di dalamnya terlambat sampai 5 detik (dicek 2026-12-27).
 */
export function fileState(file: DriveFile | null, folder: DriveFile | null, folderId: string | null): FileState {
  if (!file) return "missing";
  if (file.explicitlyTrashed) return "trashed";
  const trashedAlong = folder && isInside(file, folderId) ? folder.trashed : file.trashed;
  return trashedAlong ? "trashed" : "available";
}

/** File yang masuk Sampah bersama foldernya hanya kembali kalau foldernya yang dipulihkan. */
export function restoreTargets(file: DriveFile, folder: DriveFile | null, folderId: string | null): ("file" | "folder")[] {
  const targets: ("file" | "folder")[] = [];
  if (folder?.trashed && isInside(file, folderId)) targets.push("folder");
  // Folder milik pengguna sendiri tidak bisa disentuh app, jadi filenya yang dicoba.
  if (file.explicitlyTrashed || !targets.length) targets.push("file");
  return targets;
}
