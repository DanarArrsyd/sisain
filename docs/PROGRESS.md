# Progress

Dibaca di awal sesi dan diperbarui di akhir sesi oleh agent mana pun.

**Tahap aktif:** 1. Akun dan Sheet otomatis.
**Langkah berikutnya:** selesaikan bukti 1a dengan project asli, lalu mulai 1b (hubungkan Google Drive).
**Terhambat oleh:** project Google Cloud, dua akun test, project Supabase, dan project Vercel development dari pemilik.

## Tahap

| Tahap | Status | Bukti |
| --- | --- | --- |
| 1. Akun dan Sheet otomatis | Berjalan, 1a menunggu uji dengan project asli | Lihat catatan sesi |
| 2. Input harian | Belum mulai | |
| 3. Kewajiban dan periode | Belum mulai | |
| 4. Rencana pribadi dan Dashboard | Belum mulai | |
| 5. Rencana bersama | Belum mulai | |
| 6. Siap dibuka ke umum | Belum mulai | |

## Potongan tahap 1

| Potongan | Isi | Status |
| --- | --- | --- |
| 1a | Login Google, sesi, manifest | Kode selesai, belum diuji dengan Google dan Supabase asli |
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
