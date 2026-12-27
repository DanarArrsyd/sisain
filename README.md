# Sisain

Money tracker untuk banyak pengguna: input cepat dari HP, data dan analisis di Google Sheet milik masing-masing, dan Rencana (tabungan, iuran, event) yang bisa diisi bersama orang lain.

**Status:** desain disetujui 27 Desember 2026. Tahap 1 selesai, tahap 2 sedang dikerjakan. Lihat `docs/PROGRESS.md` untuk posisi terakhir.

## Peta dokumen

| File | Isi | Dibaca saat |
| --- | --- | --- |
| `AGENTS.md` | Aturan kerja semua AI agent | Otomatis di awal sesi |
| `CLAUDE.md` | Memuat `AGENTS.md` dan catatan khusus Claude Code | Otomatis di awal sesi |
| `docs/PRD.md` | Apa yang dibangun, untuk siapa, dan batasnya | Memulai fitur |
| `docs/ARCHITECTURE.md` | Komponen, data, kontrak API, keamanan | Menyentuh server, Sheet, atau database |
| `docs/RULES.md` | Aturan uang dan angka uji | Menyentuh perhitungan apa pun |
| `docs/DESIGN_SYSTEM.md` | Token, komponen, dan layar | Menyentuh UI |
| `docs/PROGRESS.md` | Tahap, bukti, dan catatan serah terima | Awal dan akhir sesi |
| `docs/HANDOFF.md` | Ringkasan posisi terakhir dan langkah berikutnya | Berpindah sesi atau agent |
| `design/tokens.css` | Token warna, font, dan ukuran Sisain | Menyentuh UI |
| `design/laporan/` | Contoh PDF dan template acuannya | Mengerjakan Laporan PDF |
| `design/screens/` | Gambar acuan setiap layar, daftar isinya di `README.md` folder itu | Menyentuh UI |
| `design/overview/` | Semua layar per tahap dalam satu gambar | Merencanakan tahap |
| `design/html/` | Ukuran pasti setiap layar, hanya untuk dibaca | Mengukur jarak dan teks |
| `design/icons/` | Ikon navigasi | Menyentuh UI |
| `public/icons/` | Ikon app Si Sisa, sudah disetujui | Menyentuh manifest dan brand |
| `.claude/rules/` | Pengingat yang aktif sesuai file yang dibuka | Otomatis |
| `.claude/skills/build-slice/` | Alur mengerjakan satu potongan fitur | `/build-slice` |

## Yang perlu disiapkan pemilik

Untuk development:

- Project Google Cloud khusus development dengan Drive API dan Sheets API aktif, serta OAuth client untuk web
- Dua akun Google khusus test, didaftarkan sebagai test user
- Project Supabase development dengan login Google aktif
- Nilai environment variable sesuai tabel di `docs/ARCHITECTURE.md`

Sebelum dibuka ke umum (tahap 6): project Google Cloud dan Supabase terpisah untuk production, subdomain `edanararrasyid.my.id` yang mengarah ke Vercel, landing page, kebijakan privasi, dan ketentuan layanan. Paket gratis Supabase hanya memberi 2 project aktif, jadi pastikan slotnya cukup.

Rahasia diisi langsung oleh pemilik di `.env.local` dan Vercel. Jangan ditempel di chat dengan agent.

## Menjalankan

Butuh Node.js 22.18 atau lebih baru.

```bash
npm install
cp .env.example .env.local   # lalu isi nilainya
npm run dev                  # http://localhost:3000/app
```

| Perintah | Isi |
| --- | --- |
| `npm run typecheck` | Pemeriksaan tipe |
| `npm run lint` | ESLint |
| `npm test` | Test unit |
| `npm run test:e2e` | Alur login di WebKit dengan Supabase Auth tiruan. Jalankan `npx playwright install webkit` satu kali sebelumnya |
