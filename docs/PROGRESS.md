# Progress

Dibaca di awal sesi dan diperbarui di akhir sesi oleh agent mana pun.

**Tahap aktif:** 1. Akun dan Sheet otomatis.
**Langkah berikutnya:** pemilik me-review dan merge PR 1a, lalu mulai 1b (hubungkan Google Drive).
**Terhambat oleh:** tidak ada.

## Tahap

| Tahap | Status | Bukti |
| --- | --- | --- |
| 1. Akun dan Sheet otomatis | Berjalan, 1a selesai dan menunggu review | Lihat catatan sesi |
| 2. Input harian | Belum mulai | |
| 3. Kewajiban dan periode | Belum mulai | |
| 4. Rencana pribadi dan Dashboard | Belum mulai | |
| 5. Rencana bersama | Belum mulai | |
| 6. Siap dibuka ke umum | Belum mulai | |

## Potongan tahap 1

| Potongan | Isi | Status |
| --- | --- | --- |
| 1a | Login Google, sesi, manifest | Selesai. Login asli lulus di komputer dan iPhone 13 |
| 1b | Hubungkan Google Drive | Belum mulai |
| 1c | Folder dan Sheet otomatis | Belum mulai |
| 1d | Saldo awal | Belum mulai |
| 1e | Pemulihan dan Akun Google | Belum mulai |

Keputusan yang disetujui bersama rencana:

- Perkiraan gajian disimpan di tab `_meta`.
- Sampai Beranda ada di tahap 2, saldo awal dan "Nanti saja" menuju Akun Google. Layar itu mendapat keadaan "Belum tersambung".
- "Tambah akun lain" disembunyikan sampai tahap 2.
- Kategori bawaan. Keluar: Makan, Transport, Belanja, Kos, Tagihan, Tidak tercatat. Masuk: Gaji, Jualan, Tidak tercatat.
- Tab Dashboard di tahap 1 hanya berisi susunan. Rumus dan grafiknya di tahap 4.
- "Hapus akun" dan link ketentuan disembunyikan sampai tahap 6.

## Catatan sesi

Terbaru di atas. Simpan 10 catatan terakhir, sisanya hapus karena riwayat ada di Git.

### 2026-12-27, Claude Code (uji iPhone 13)
Selesai: deploy development di `https://sisain-dev.vercel.app` dan uji login di iPhone 13.
Bukti: pemilik melaporkan login berhasil dari Safari dan dari ikon Home Screen. Log Supabase mencatat dua login iPhone yang tuntas, tetapi tidak bisa membedakan Safari dan Home Screen. Login email di Supabase sudah mati dan pendaftaran Google terbuka.
Belum selesai: client secret Google yang lama perlu dinonaktifkan pemilik, kalau belum. Tampilan bagian atas layar dari ikon Home Screen belum dilihat agent.
Perlu diketahui sesi berikutnya: project Vercel `sisain-dev` tidak tersambung ke GitHub. Deploy ulang memakai `vercel deploy --prod`. Fungsinya berjalan di `dub1` supaya dekat Supabase development. Untuk 1b, tambahkan `https://sisain-dev.vercel.app/api/google/callback` ke OAuth client. Callback ganda yang dicatat di bawah bukan kegagalan login: di komputer ada permintaan kedua dari user agent lain, kemungkinan pratinjau link, dan di iPhone callback tambahannya tidak diawali proses login.

### 2026-12-27, Claude Code (uji login asli)
Selesai: project Google Cloud `sisain-dev` (Drive API, Sheets API, OAuth client, empat scope non-sensitif) dan migrasi `profiles` di project Supabase `sisain`.
Bukti: pemilik login dengan dua akun Google lewat `localhost:3000`. Di database, keduanya punya profil dan masing-masing hanya bisa membaca satu profil, miliknya sendiri. Test RLS lulus 6 dari 6 di Postgres project itu. Pemeriksaan keamanan Supabase tidak menemukan masalah. `npm run test:e2e` lulus 12 dari 12.
Belum selesai: uji dari Safari iPhone 13 dan ikon Home Screen. Pendaftaran lewat email di Supabase masih aktif dan harus dimatikan pemilik. Client secret Google yang lama perlu dinonaktifkan.
Perlu diketahui sesi berikutnya: project Supabase development ada di `eu-west-1`. Untuk production pilih Singapura. `next dev` menambah isi `AGENTS.md`, jadi `agentRules` dan `agentUpgrade` dimatikan di `next.config.ts`. Satu callback login pernah datang tanpa cookie, ditolak, lalu callback dari browser pemilik berhasil. Asal permintaan pertama itu belum diketahui.

### 2026-12-27, Claude Code
Selesai: kode 1a. Login Google lewat Supabase Auth, sesi di cookie HttpOnly, keluar, layar masuk beserta pesan batal dan gagal, manifest, dan migrasi `profiles` dengan RLS.
Bukti: `npm run typecheck`, `npm run lint`, dan `npm test` (2 test) lulus. `npm run test:e2e` lulus 12 dari 12 di WebKit, lebar 390 dan 360, memakai Supabase Auth tiruan, termasuk isolasi dua akun. Beda piksel layar masuk dengan `masuk.png` 2,21%, dari logo Google di tombol.
Belum selesai: login dengan Google dan Supabase asli, uji di iPhone 13 dari Home Screen, dan test RLS di `supabase/tests/database/`. Migrasi belum pernah dijalankan karena Docker mati dan project Supabase belum ada.
Perlu diketahui sesi berikutnya: Akun Google baru menampilkan email dan Keluar, bagian lain menyusul di 1b dan 1e. `/` masih mengalihkan ke `/app` sampai landing page dibuat di tahap 6. Pesan login gagal belum punya gambar acuan, gayanya mengikuti `membuat-sheet-gagal.png`. Font tombol Google memakai Plus Jakarta Sans, cek ulang sebelum verifikasi Google di tahap 6. Layar offline butuh service worker yang dikerjakan di tahap 2.

Format:

```
### YYYY-MM-DD, nama agent
Selesai:
Bukti: perintah dan hasilnya
Belum selesai:
Perlu diketahui sesi berikutnya:
```
