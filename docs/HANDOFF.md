# Handoff
Updated: 2026-12-31 oleh Claude Code

## Goal
Tahap 2, input harian, dipecah menjadi 2a sampai 2f. Potongan berikutnya 2e, Riwayat dan filter. Status dan bukti ada di `docs/PROGRESS.md`.

## Done
- Tahap 1, lewat PR 1 sampai 5.
- 2a Beranda (PR 6), 2b belanja dan tarik tunai (PR 7), perbaikan tab lama (PR 8), 2c offline (PR 9), dan 2d uang masuk serta akun (PR 10). Semuanya sudah di `main` dan diuji pemilik dengan Google asli serta iPhone 13.
- Terakhir: 89 test unit dan 178 test alur lulus dengan Google tiruan.

## In progress
- Tidak ada kode yang setengah jadi. Branch `feat/2e-riwayat` dibuat dari `main` dan baru berisi pembaruan dokumen ini.

## Next step
1. Tulis rencana 2e, lalu tunggu persetujuan pemilik. Jangan menulis kode sebelum itu.
2. Kerjakan di branch `feat/2e-riwayat`.

## Bekal untuk rencana 2e
- Baca: bagian "Riwayat" di `docs/RULES.md`, `docs/PRD.md`, dan `docs/DESIGN_SYSTEM.md`. Gambar: `riwayat.png`, `riwayat-filter.png`, `riwayat-akun.png`, `riwayat-kosong.png`.
- Difilter di HP dari data yang sudah ada, 50 baris sekali muat, tanpa permintaan baru ke Google.
- Disembunyikan: tombol PDF (tahap 4), Periode gajian, Gaji, dan Refund (tahap 3). Pencarian dan kategori tetap dibuat walaupun tidak ada di gambar.
- Pintu masuknya: "Lihat riwayat" di Beranda, menu Riwayat di Lainnya, dan baris akun di Beranda serta `src/app/app/saldo/accounts-screen.tsx`, yang saat itu mendapat panah.
- Pakai ulang: `useLedger` (sudah memuat antrean dan tanda belum terkirim), `newestFirst` dan `balances` di `src/domain/ledger.ts`, `TransactionRow`, `MoneyText`, dan `ChoiceChips`. Daftarkan halamannya di `offline-screen.tsx`.
- Belum ada: total per rentang dan per hari, saldo berjalan, dan penggabungan baris dengan `grup` yang sama.
- Menyentuh baris untuk membuka detail adalah 2f.

## Decisions
- Keputusan tahap 1 dan 2 ada di `docs/PROGRESS.md`, aturan uangnya di `docs/RULES.md`.
- Alur kerja: rencana disetujui, bangun, lapor, lalu commit, PR, dan deploy setelah diminta. Pemilik menguji di iPhone 13, agent mencocokkan log, dan merge hanya kalau disetujui.
- 2026-12-27: akun Google dari tahap 1 menjadi akun test, dan tidak akan dipakai untuk transaksi asli di produksi.

## Open issues / risks
- Akun test itu juga akun Google sehari-hari pemilik. Hanya sentuh folder dan Sheet yang dibuat Sisain.
- `sisain-dev.vercel.app` menjalankan commit `1c7042d`. Kode app-nya sama dengan `main`.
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
- test: `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e -- --workers=6` (sekitar 5 menit)
- build: `npm run build`
- deploy, setelah disetujui: `vercel deploy --prod`. Push tidak men-deploy. Kalau dijawab "Not authorized", ulangi sekali.
- log: `vercel logs https://sisain-dev.vercel.app --since 1h --limit 200 --query "/api/sheet/entry" --json`. Tanpa `--query`, hasilnya bisa terpotong.
