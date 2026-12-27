# AGENTS.md

Aturan kerja untuk semua AI agent di repo ini (Claude Code, Codex, Antigravity, OpenCode).

## Project

**Sisain** adalah PWA money tracker untuk banyak pengguna. Data pribadi tinggal di Google Sheet milik tiap pengguna, Rencana bersama di Supabase. App hanya mencatat, tidak pernah memindahkan uang.

"Pemilik" di dokumen ini berarti pemilik produk, yaitu Danar.

Stack: Next.js (App Router) + TypeScript di Vercel, Google Drive API dan Sheets API, Supabase (Auth, Postgres, RLS). Jangan ganti atau tambah stack tanpa persetujuan pemilik.

Perangkat acuan: iPhone 13 dengan Safari, dipasang ke Home Screen. Jangan memakai API yang hanya ada di Chrome tanpa jalur cadangan.

## Mulai sesi

1. Baca `docs/PROGRESS.md`. Kerjakan tahap yang sedang aktif saja.
2. Baca dokumen yang sesuai tugas, bukan semuanya:
   - perhitungan uang: `docs/RULES.md`
   - server, Sheet, database, keamanan: `docs/ARCHITECTURE.md`
   - tampilan: `docs/DESIGN_SYSTEM.md` dan gambar layarnya di `design/screens/README.md`
   - cakupan fitur: `docs/PRD.md`
3. Periksa kode dan struktur yang sudah ada sebelum mengubah file.

## Gerbang persetujuan

- Selama status `docs/PRD.md` belum "Disetujui", jangan membuat fitur bisnis. Diskusi, audit, dan perbaikan dokumen boleh.
- Sebelum mulai satu tahap, tulis rencana singkat dan tunggu persetujuan pemilik.
- Minta persetujuan dulu untuk: package baru, perubahan arsitektur, perubahan aturan uang, perubahan struktur Sheet, migrasi database, scope Google baru, deploy, dan apa pun yang menghapus data.
- Kalau dokumen dan permintaan pemilik bertentangan, tunjukkan bentroknya dan tanya. Jangan memilih diam-diam.

## Larangan mutlak

- Jangan memakai float untuk uang. Rupiah selalu integer.
- Jangan menaruh rahasia di kode, log, chat, commit, atau variabel `NEXT_PUBLIC_`.
- Jangan menerima ID pengguna, ID spreadsheet, atau token dari client. Ambil dari sesi di server.
- Jangan membuat jalan yang memungkinkan satu pengguna membaca data pengguna lain, termasuk lewat cache, log, atau halaman admin.
- Jangan memanggil Google API dari browser. Semua lewat server Next.js.
- Jangan meminta scope Google selain identitas dasar dan `drive.file`.
- Jangan menulis ke Sheet berdasarkan nomor baris dari pembacaan sebelumnya. Cari ulang berdasarkan ID.
- Jangan memakai akun atau Sheet pengguna asli untuk test. Pakai akun Google khusus test.
- Jangan mengarang data, angka, perintah, atau hasil test.
- Jangan mengarang tampilan. Setiap layar mengikuti gambarnya di `design/screens/`. Kalau gambarnya belum ada, tanya pemilik dulu.

## Cara menulis kode

- Perubahan terkecil yang menyelesaikan tugas secara utuh. Jangan menambah fitur, opsi, atau abstraksi yang tidak diminta.
- Utamakan fitur bawaan platform dan Node.js sebelum menambah package.
- Identifier kode memakai bahasa Inggris. Nama tab dan kolom Sheet serta teks UI memakai bahasa Indonesia. Pemetaannya hanya di satu file.
- Semua perhitungan uang ada di `src/domain/` sebagai fungsi murni. Komponen dan route tidak menghitung ulang.
- Validasi semua input di server, walaupun sudah divalidasi di HP.
- Komentar hanya untuk alasan yang tidak terlihat dari kode.
- Cek dokumentasi resmi untuk Next.js, Supabase, dan Google API sesuai versi yang terpasang. Jangan mengandalkan ingatan.

## Selesai berarti

- Kriteria selesai tahap itu terpenuhi dan dibuktikan dengan perintah yang benar-benar dijalankan.
- Route yang menyentuh data pribadi punya test isolasi dengan dua akun.
- Typecheck, lint, dan test lulus. Perubahan aturan uang punya test di `src/domain/`.
- Screenshot hasil di 390 x 844 sudah dibandingkan dengan gambar acuannya, dan bedanya disebutkan.
- Perubahan UI sudah dijalankan dan diklik di lebar 360px, termasuk keadaan kosong, memuat, gagal, dan offline.
- `docs/PROGRESS.md` diperbarui: apa yang selesai, buktinya, dan langkah berikutnya.
- Yang tidak bisa diuji disebut terus terang.

## Git

- Satu branch per potongan fitur. Jangan commit langsung ke `main`.
- Conventional Commits. Commit, push, dan merge hanya kalau diminta pemilik.

## Skill

Pakai kalau tersedia. Kalau tidak, ikuti dokumen di repo ini, karena aturan wajibnya sudah tertulis di sini.

| Situasi | Skill |
| --- | --- |
| Bicara dengan pemilik di terminal | `caveman` |
| Menulis fitur | `ponytail`, `lean-build` |
| Membangun atau mengubah UI | `antislop`, `antislop-ui`, `antislop-layoutmobile`, `antislop-human` |
| Menulis teks UI | `antislop-copywriting` |
| Menulis komentar kode | `antislop-code` |
| Bug yang penyebabnya belum jelas | `investigate-first`, lalu `surgical-patch` |
| Sebelum deploy, atau menyentuh login dan akses | `laravel-security-checklist` (mencakup Next.js dan Supabase) |
| Membuktikan pekerjaan selesai | `verify-and-stop` |
| Pesan commit | `caveman-commit` |

Batasannya:

- `caveman` hanya untuk percakapan. Dokumen, teks UI, komentar, dan peringatan risiko tetap kalimat lengkap.
- `antislop` memakai **Mode 1 (DURING)**. Ini default repo, jadi tidak perlu bertanya di tiap sesi. `docs/DESIGN_SYSTEM.md` berperan sebagai `DESIGN.md`.
- Jangan pakai skill yang membawa arah visual sendiri: `ui-ux-pro-max`, `design-taste-frontend`, `hallmark`, `minimalist-ui`, `ckmdesign`. Arah visual sudah ditetapkan.
- Urutan kalau bertentangan: permintaan pemilik, `AGENTS.md`, `docs/`, baru skill.

## Bahasa

Bicara dengan pemilik memakai bahasa Indonesia santai (lo/gw), jawaban dulu baru alasan. Teks di dalam app memakai bahasa Indonesia formal-netral.
