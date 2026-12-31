# Handoff
Updated: 2026-12-31 oleh Claude Code

## Goal
Tahap 2, input harian, dipecah menjadi 2a sampai 2f. Potongan berikutnya 2f, detail, ubah, hapus, dan konflik. Status dan bukti ada di `docs/PROGRESS.md`.

## Done
- Tahap 1, lewat PR 1 sampai 5.
- 2a Beranda (PR 6), 2b belanja dan tarik tunai (PR 7), perbaikan tab lama (PR 8), 2c offline (PR 9), dan 2d uang masuk serta akun (PR 10). Semuanya sudah di `main` dan diuji pemilik dengan Google asli serta iPhone 13.
- Terakhir: 89 test unit dan 178 test alur lulus dengan Google tiruan.

## In progress
- Tidak ada kode yang setengah jadi. 2e sudah di `main` lewat PR 11 dan diuji pemilik di iPhone 13.

## Next step
1. Buat branch baru dari `main`, tulis rencana 2f (detail, ubah, hapus, konflik), lalu tunggu persetujuan pemilik. Jangan menulis kode sebelum itu.
2. Pintu masuk 2f adalah baris di Riwayat, yang sekarang belum bisa disentuh. Gambar: `detail-transaksi.png`, `ubah-transaksi.png`, `hapus-transaksi.png`, `ubah-konflik.png`.

## Decisions
- Keputusan tahap 1 dan 2 ada di `docs/PROGRESS.md`, aturan uangnya di `docs/RULES.md`.
- Alur kerja: rencana disetujui, bangun, lapor, lalu commit, PR, dan deploy setelah diminta. Pemilik menguji di iPhone 13, agent mencocokkan log, dan merge hanya kalau disetujui.
- 2026-12-27: akun Google dari tahap 1 menjadi akun test, dan tidak akan dipakai untuk transaksi asli di produksi.

## Open issues / risks
- Kalau internet putus saat Beranda sudah terbuka, sentuhan pertama ke baris akun membuka Riwayat tanpa akun terpilih. Datanya tetap benar.
- Akun test itu juga akun Google sehari-hari pemilik. Hanya sentuh folder dan Sheet yang dibuat Sisain.
- `sisain-dev.vercel.app` menjalankan commit `1dc035a`, dan kode app-nya sama dengan `main`.
- Belum dicoba dengan Google asli: beberapa catatan offline sekaligus, tarik tunai offline, belanja dengan e-wallet, dan pergantian akun di tab lama.
- Beranda pemilik kemungkinan masih menampilkan peringatan Perlu dicek. Alasannya belum diketahui.
- Kalau sinyal sangat lemah tetapi tidak putus, membuka app tetap menunggu server.
- Izin Google habis tiap 7 hari selama OAuth berstatus Testing. Izin dari 27 Desember 2026 perlu dihubungkan ulang sekitar 3 Januari 2027.
- Pembatasan jumlah permintaan belum ada. Wajib sebelum tahap 6.
- Client secret Google yang lama perlu dinonaktifkan pemilik, kalau belum.
- Server tiruan tidak cukup. Uji ke Google asli berkali-kali menemukan hal yang tidak terlihat di sana.
- Email akun test yang memuat kata seperti `gagal`, `putus`, `hilang`, `lambat`, `tolak`, atau `telan` memicu keadaan khusus di `e2e/fake-supabase.ts`. Jangan pakai email yang sama di dua test.

## Commands
- dev: `npm run dev`, lalu buka http://localhost:3000/app. Rahasianya sudah ada di `.env.local` di Mac pemilik.
- test: `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e -- --workers=6` (sekitar 5 menit). Kalau banyak yang melewati 30 detik, komputernya sibuk: ulangi dengan `--workers=3`.
- build: `npm run build`
- deploy, setelah disetujui: `vercel deploy --prod`. Push tidak men-deploy. Kalau dijawab "Not authorized", ulangi sekali.
- log: `vercel logs https://sisain-dev.vercel.app --since 1h --limit 200 --query "/api/sheet/entry" --json`. Tanpa `--query`, hasilnya bisa terpotong.
