export const dynamic = "force-static";

/**
 * Hanya menyimpan halaman offline yang tidak memuat data siapa pun, beserta file statisnya.
 * Halaman /app dari server, /api, dan /auth sengaja tidak pernah disimpan, karena isinya milik satu pengguna.
 */
const worker = (version: string) => `
const CACHE = "sisain-${version}";
const SHELL = "/app/offline";
const assets = (text) => [...new Set(text.match(/\\/_next\\/static\\/[^"'\\\\\\s)<>]+/g) ?? [])];

async function install() {
  const cache = await caches.open(CACHE);
  // Tanpa cookie, supaya yang tersimpan pasti bukan milik pengguna yang sedang masuk.
  const shell = await fetch(SHELL, { credentials: "omit", cache: "reload" });
  if (!shell.ok) throw new Error("Halaman offline tidak bisa diambil");
  const files = assets(await shell.clone().text());
  await cache.addAll(files);
  for (const file of files.filter((name) => name.includes(".css"))) {
    const css = await (await cache.match(file)).text();
    const urls = [...css.matchAll(/url\\(["']?([^"')]+)["']?\\)/g)].map(([, url]) => new URL(url, new URL(file, location.origin)));
    await cache.addAll([...new Set(urls.filter(({ origin }) => origin === location.origin).map(({ href }) => href))]);
  }
  await cache.put(SHELL, shell);
  await self.skipWaiting();
}

async function activate() {
  const names = await caches.keys();
  await Promise.all(names.filter((name) => name.startsWith("sisain-") && name !== CACHE).map((name) => caches.delete(name)));
  await self.clients.claim();
}

self.addEventListener("install", (event) => event.waitUntil(install()));
self.addEventListener("activate", (event) => event.waitUntil(activate()));
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  if (request.mode === "navigate" && (url.pathname === "/app" || url.pathname.startsWith("/app/"))) {
    // Internet selalu dicoba dulu, jadi pengguna online selalu mendapat versi terbaru.
    event.respondWith(fetch(request).catch(async () => (await caches.match(SHELL)) ?? Response.error()));
  } else if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(caches.match(request).then((saved) => saved ?? fetch(request)));
  }
});
`;

/** Dibuat sekali saat build. Penandanya berganti di setiap build, supaya HP mengambil halaman offline yang baru. */
export function GET() {
  return new Response(worker(String(Date.now())), {
    headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-cache" },
  });
}
