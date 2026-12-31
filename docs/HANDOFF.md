# Handoff
Updated: 2026-12-31 oleh Claude Code

## Goal
Tahap 2, input harian. Rencananya disetujui pemilik dan dipecah menjadi 2a sampai 2f, lihat `docs/PROGRESS.md`.

## Done
- Tahap 1 selesai, PR 1 sampai 5 sudah di-merge ke `main`.
- 2c selesai dan masuk ke `main` lewat PR 9. Satu catatan offline dari iPhone 13 sudah terkirim ke Google asli.
- Tab lama tidak bisa mengubah data akun yang baru masuk, lewat PR 8.
- 2b selesai dan masuk ke `main` lewat PR 7. Pemilik sudah menguji dengan Google asli dan iPhone 13.
- 2a selesai dan masuk ke `main` lewat PR 6, termasuk ikon memuat. 62 test unit dan 108 test alur lulus dengan Google tiruan. Pemilik sudah menguji dengan Google asli dan iPhone 13.

## In progress
- Kode 2d selesai di branch `feat/2d-akun`. 89 test unit dan 178 test alur lulus dengan Google tiruan. Belum di-deploy. Cek `git status`, karena bisa jadi belum di-commit.

## Next step
1. Minta izin, lalu commit, push, buka PR, dan deploy 2d ke `sisain-dev`.
2. Pemilik menguji di iPhone 13: tambah e-wallet, uang masuk, pindah dengan biaya, lalu cocokkan Cash. Cek Sheet, termasuk dropdown akun di tab Transaksi.
3. Catat bukti. Merge hanya kalau pemilik menyetujui, lalu tulis rencana 2e.

## Decisions
- Keputusan tahap 1 dan 2 ada di `docs/PROGRESS.md`, aturan uangnya di `docs/RULES.md`.
- 2026-12-27: pemilik menetapkan akun Google yang dipakai di tahap 1 sebagai akun test. Akun itu tidak akan dipakai untuk transaksi asli di produksi.
- Alur kerja: satu potongan per branch dan PR, lapor, lalu berhenti sampai pemilik memilih langkah berikutnya.
- Migrasi dijalankan lewat connector Supabase setelah disetujui, lalu nama filenya disamakan dengan versi di sana.

## Open issues / risks
- Akun test itu juga akun Google sehari-hari pemilik. Hanya sentuh folder dan Sheet yang dibuat Sisain, jangan file lain di Drive-nya.
- `sisain-dev.vercel.app` menjalankan commit `5e004b7`. Kode app-nya sama dengan `main`, belum memuat 2d.
- Beberapa catatan sekaligus dan tarik tunai offline belum dicoba dengan Google asli.
- Izin Google habis tiap 7 hari selama OAuth berstatus Testing, jadi akun test perlu dihubungkan ulang.
- Sheet yang dibuat sebelum 2a belum punya kategori "Biaya admin" dan "Bonus". App menambahkannya saat pertama dipakai.
- Pembatasan jumlah permintaan belum ada. Wajib sebelum tahap 6.
- Client secret Google yang lama perlu dinonaktifkan pemilik, kalau belum.
- Server tiruan tidak cukup. Uji ke Google asli berkali-kali menemukan hal yang tidak terlihat di sana, lihat `docs/ARCHITECTURE.md`.
- Di `e2e/fake-supabase.ts`, kata seperti `gagal`, `putus`, `hilang`, `lambat`, `macet`, dan `dicabut` di email akun test memicu keadaan khusus.

## Commands
- dev: `npm run dev`, lalu buka http://localhost:3000/app. Rahasianya sudah ada di `.env.local` di Mac pemilik.
- test: `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e -- --workers=6`
- build: `npm run build`
- deploy, setelah disetujui: `vercel deploy --prod`. Project Vercel tidak tersambung ke GitHub, jadi push tidak men-deploy.
