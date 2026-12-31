# Handoff
Updated: 2027-01-01 oleh Claude Code

## Goal
Tahap 3, kewajiban dan periode. Tahap 2 ditutup pemilik pada 2027-01-01. Status dan bukti ada di `docs/PROGRESS.md`.

## Done
- Tahap 1, lewat PR 1 sampai 5.
- 2a Beranda (PR 6), 2b belanja dan tarik tunai (PR 7), perbaikan tab lama (PR 8), 2c offline (PR 9), 2d uang masuk serta akun (PR 10), 2e Riwayat (PR 11), dan 2f ubah serta hapus (PR 12). Semuanya sudah di `main` dan diuji pemilik dengan Google asli serta iPhone 13.
- Terakhir: 121 test unit dan 218 test alur lulus dengan Google tiruan.

## In progress
- 3a ada di branch `feat/3a-gaji-periode`, PR 14, dan sudah di-deploy ke `sisain-dev`. Gaji, perkiraan, ubah, dan hapus terbukti di log Google asli. PR itu juga memuat dokumen pembagian tahap 3.

## Next step
1. Pastikan dengan pemilik: satu baris Gaji yang diketik di Sheet tanpa menyentuh kotak `mulai_periode` memunculkan periode baru di Riwayat. App baru membaca Sheet lagi kalau datanya lebih dari 1 menit. Kalau periodenya tidak muncul, bahas aturannya sebelum merge.
2. Merge PR 14 hanya setelah itu dan setelah disetujui.
3. Setelah 3a di-merge, tulis rencana 3b (tagihan, skema Sheet versi 2). Pembagian 3a sampai 3g ada di `docs/PROGRESS.md`.

## Decisions
- Keputusan tahap 1 dan 2 ada di `docs/PROGRESS.md`, aturan uangnya di `docs/RULES.md`.
- Alur kerja: rencana disetujui, bangun, lapor, lalu commit, PR, dan deploy setelah diminta. Pemilik menguji di iPhone 13, agent mencocokkan log, dan merge hanya kalau disetujui.
- 2026-12-27: akun Google dari tahap 1 menjadi akun test, dan tidak akan dipakai untuk transaksi asli di produksi.

## Open issues / risks
- Kalau internet putus saat Beranda sudah terbuka, sentuhan pertama ke baris akun atau transaksi membuka Riwayat tanpa pilihan itu. Datanya tetap benar.
- Kalau Sheet disortir tepat saat app mengubah atau menghapus, baris yang salah bisa kena. App memperingatkan, tetapi tidak memulihkannya.
- Akun test itu juga akun Google sehari-hari pemilik. Hanya sentuh folder dan Sheet yang dibuat Sisain.
- `sisain-dev.vercel.app` menjalankan commit `4dc3105`, yaitu `main` ditambah 3a.
- Belum dicoba dengan Google asli: beberapa catatan offline sekaligus, kiriman offline ganda, tarik tunai offline, baris salinan, belanja dengan e-wallet, konflik saat menghapus, dan pergantian akun di tab lama.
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
