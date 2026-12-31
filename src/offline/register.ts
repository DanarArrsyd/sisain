/** Di development tidak dipasang, supaya perubahan kode selalu langsung terlihat. */
export function registerOffline(): void {
  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
  // Safari boleh menolak. Antreannya tetap hanya penampungan sementara.
  navigator.storage?.persist?.().catch(() => {});
  // Kegagalannya hanya berarti app tidak bisa dibuka tanpa internet.
  navigator.serviceWorker.register("/sw.js", { scope: "/app", updateViaCache: "none" }).catch(() => {});
}
