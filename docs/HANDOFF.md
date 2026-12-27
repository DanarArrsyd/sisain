# Handoff
Updated: 2026-12-27 malam oleh Claude Code

## Goal
Tahap 2, input harian. Rencananya disetujui pemilik dan dipecah menjadi 2a sampai 2f, lihat `docs/PROGRESS.md`.

## Done
- Tahap 1 selesai, PR 1 sampai 5 sudah di-merge ke `main`.
- Kode 2a di branch `feat/2a-beranda`, PR 6, terbuka dan belum di-merge. 62 test unit dan 108 test alur lulus dengan Google tiruan.

## In progress
- 2a dan ikon memuat sudah di-deploy ke `sisain-dev` dari commit `8fd5ba5`. Pemilik menyatakan uji 2a dengan Google asli sesuai semua.
- Transisi ikon memuat ke isi halaman lulus test, tetapi belum dilihat pemilik di iPhone 13.

## Next step
1. Pemilik melihat transisi ikon memuat di iPhone 13.
2. Merge PR 6 hanya kalau pemilik menyetujui.
3. Mulai 2b, catat belanja dan tarik tunai, di branch baru dari `main`.

## Decisions
- Keputusan tahap 1 dan 2 ada di `docs/PROGRESS.md`, aturan uangnya di `docs/RULES.md`.
- 2026-12-27: pemilik menetapkan akun Google yang dipakai di tahap 1 sebagai akun test. Akun itu tidak akan dipakai untuk transaksi asli di produksi.
- Alur kerja: satu potongan per branch dan PR, lapor, lalu berhenti sampai pemilik memilih langkah berikutnya.
- Migrasi dijalankan lewat connector Supabase setelah disetujui, lalu nama filenya disamakan dengan versi di sana.

## Open issues / risks
- Akun test itu juga akun Google sehari-hari pemilik. Hanya sentuh folder dan Sheet yang dibuat Sisain, jangan file lain di Drive-nya.
- `sisain-dev.vercel.app` menjalankan 2a dari branch, sedangkan `main` masih di tahap 1.
- Izin Google habis tiap 7 hari selama OAuth berstatus Testing, jadi akun test perlu dihubungkan ulang.
- Sheet yang dibuat sebelum 2a belum punya kategori "Biaya admin" dan "Bonus", padahal 2b membutuhkannya.
- Pembatasan jumlah permintaan belum ada. Wajib sebelum tahap 6.
- Client secret Google yang lama perlu dinonaktifkan pemilik, kalau belum.
- Server tiruan tidak cukup. Uji ke Google asli berkali-kali menemukan hal yang tidak terlihat di sana, lihat `docs/ARCHITECTURE.md`.
- Di `e2e/fake-supabase.ts`, kata seperti `gagal`, `putus`, `hilang`, `lambat`, `macet`, dan `dicabut` di email akun test memicu keadaan khusus.

## Commands
- dev: `npm run dev`, lalu buka http://localhost:3000/app. Rahasianya sudah ada di `.env.local` di Mac pemilik.
- test: `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e -- --workers=6`
- build: `npm run build`
- deploy, setelah disetujui: `vercel deploy --prod`. Project Vercel tidak tersambung ke GitHub, jadi push tidak men-deploy.
