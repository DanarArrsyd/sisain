# Progress

Dibaca di awal sesi dan diperbarui di akhir sesi oleh agent mana pun.

**Tahap aktif:** 1. Akun dan Sheet otomatis.
**Langkah berikutnya:** pemilik me-review dan merge PR 1e, lalu periksa kriteria tahap 1 di `docs/PRD.md`.
**Terhambat oleh:** tidak ada.

## Tahap

| Tahap | Status | Bukti |
| --- | --- | --- |
| 1. Akun dan Sheet otomatis | Berjalan, 1a selesai, 1a sampai 1d selesai, 1e menunggu review | Lihat catatan sesi |
| 2. Input harian | Belum mulai | |
| 3. Kewajiban dan periode | Belum mulai | |
| 4. Rencana pribadi dan Dashboard | Belum mulai | |
| 5. Rencana bersama | Belum mulai | |
| 6. Siap dibuka ke umum | Belum mulai | |

## Potongan tahap 1

| Potongan | Isi | Status |
| --- | --- | --- |
| 1a | Login Google, sesi, manifest | Selesai. Login asli lulus di komputer dan iPhone 13 |
| 1b | Hubungkan Google Drive | Selesai. Terbukti dengan Google asli di komputer dan iPhone 13 |
| 1c | Folder dan Sheet otomatis | Selesai. Terbukti dengan Google asli, kecuali putus di tengah yang baru diuji dengan Google tiruan |
| 1d | Saldo awal | Selesai. Terbukti dari iPhone 13 ke Sheet asli |
| 1e | Pemulihan dan Akun Google | Terbukti dengan Google asli, kecuali layar Sheet terhapus permanen |

Keputusan yang disetujui bersama rencana:

- Perkiraan gajian disimpan di tab `_meta`.
- Sampai Beranda ada di tahap 2, saldo awal dan "Nanti saja" menuju Akun Google. Layar itu mendapat keadaan "Belum tersambung".
- "Tambah akun lain" disembunyikan sampai tahap 2.
- Kategori bawaan. Keluar: Makan, Transport, Belanja, Kos, Tagihan, Tidak tercatat. Masuk: Gaji, Jualan, Tidak tercatat.
- Tab Dashboard di tahap 1 hanya berisi susunan. Rumus dan grafiknya di tahap 4.
- "Hapus akun" dan link ketentuan disembunyikan sampai tahap 6.

## Catatan sesi

Terbaru di atas. Simpan 10 catatan terakhir, sisanya hapus karena riwayat ada di Git.

### 2026-12-27, Claude Code (uji 1e dengan Google asli)
Selesai: deploy 1e ke `sisain-dev`, lalu pemilik menguji zona waktu, Sampah, dan putuskan Drive.
Bukti: log mencatat zona waktu, pemulihan, dan pemutusan yang berhasil. Setelah izin dicabut lewat app dan dihubungkan ulang, folder dan Sheet yang tersambung sama persis dengan sebelumnya, masih terbaca, dan tidak ada file baru. Risiko kehilangan akses di catatan sebelumnya tidak terjadi lewat jalur ini.
Perbaikan: setelah hubungkan ulang, app selalu menampilkan "Sheet sudah jadi" walaupun saldonya sudah ada. Sekarang server yang menentukan layar berikutnya. Test lama menerima dua layar sehingga tidak menangkapnya, dan sudah diperketat.
Pencabutan dari halaman akun Google juga diuji: token lama ditolak dengan `invalid_grant`, app menampilkan "Koneksi Google terputus", dan setelah dihubungkan ulang app langsung kembali ke Sheet yang sama dengan semua isinya.
Belum selesai: layar Sheet terhapus permanen belum diuji lewat app dengan Google asli.

### 2026-12-27, Claude Code (kode 1e)
Selesai: layar Sheet di Sampah, Sheet terhapus permanen, dan Google terputus. Zona waktu dan putuskan Google Drive di Akun Google.
Bukti: typecheck, lint, dan `npm test` (42 test) lulus. `npm run test:e2e` lulus 68 dari 68 di WebKit dengan Google tiruan. Perilaku Sampah, pulihkan, dan hapus permanen dicek di file sementara di Google asli, lalu filenya dihapus.
Belum selesai: **menghubungkan ulang setelah izin dicabut belum terbukti dengan Google asli.** Jawaban Google di forum tahun 2015 menyebut app kehilangan akses `drive.file` ke file lama setelah izinnya dicabut. Kalau masih begitu, Sheet yang masih utuh akan tampil sebagai "dihapus permanen", dan app membuat Sheet baru yang kosong. Ini harus dibuktikan sebelum tahap 1 dianggap selesai.
Perlu diketahui sesi berikutnya: mengganti zona waktu hanya mengubah profil, belum zona waktu di Sheet. Dialog putuskan belum punya gambar acuan dan mengikuti `hapus-akun.png`. "Rencana bersama tidak ikut hilang", jumlah transaksi tertunda, panah kembali, dan "Hapus akun" disembunyikan sampai fiturnya ada. Pembatasan jumlah permintaan belum ada.

### 2026-12-27, Claude Code (uji 1d di iPhone 13)
Selesai: deploy 1d ke `sisain-dev`, dan saldo awal diisi pemilik dari iPhone 13.
Bukti: log mencatat satu penyimpanan yang berhasil. Di Sheet asli ada tepat dua akun, M-Banking dan Cash, dengan saldo berupa angka bulat, tanggal hari itu, dan `TRUE`. Perkiraan gajian tersimpan di `_meta`. Saat app dibuka lagi, `/app` langsung menuju Akun Google. File yang sudah diganti nama dan dipindahkan tetap menjadi tujuan penulisan.
Pemilik memastikan angka di Sheet sama dengan yang diketik.
Belum selesai: agent belum melihat tampilan pemilih tanggal di iPhone.

### 2026-12-27, Claude Code (kode 1d)
Selesai: layar Isi saldo awal, input nominal dengan titik ribuan, aturan nominal dan tanggal di `src/domain/`, serta penulisan akun dan perkiraan gajian dalam satu batch.
Bukti: typecheck, lint, dan `npm test` (36 test) lulus. `npm run test:e2e` lulus 50 dari 50 di WebKit dengan Google tiruan, termasuk keadaan awal di `docs/RULES.md`, jawaban yang hilang, lima permintaan bersamaan, dan isolasi dua akun. Penulisan juga dijalankan ke Google Sheets asli di file sementara: masuk di baris 2 dan 3, simpan ulang tidak dobel, dan saldo yang berbeda ditolak. File itu sudah dihapus.
Belum selesai: alur lewat app dengan Google asli dan pemilih tanggal di iPhone 13 belum diuji.
Perlu diketahui sesi berikutnya: `/app` membaca tab Akun setiap kali dibuka untuk tahu saldo awal sudah diisi atau belum, jadi tidak ada penanda di database. Kalau Sheet tidak bisa dibaca, `/app` sementara menuju Akun Google sampai layar pemulihan ada di 1e. Perkiraan gajian boleh kosong, dan tanggal yang sudah lewat ditolak.

### 2026-12-27, Claude Code (uji 1c dengan Google asli)
Selesai: migrasi `sheet_setup`, deploy ke `sisain-dev`, dan pembuatan Sheet lewat app di akun test.
Bukti: dari delapan permintaan kunci bersamaan ke database asli, hanya satu yang dapat. Pemilik membuat Sheet lewat app, dan log mencatat empat langkah selesai dalam 6 detik. Di Drive ada tepat satu folder dan satu file, ID-nya cocok dengan database, dan semua tab, header, kategori awal, serta versi skema sesuai template.
Perbaikan: kolom kotak centang diganti validasi TRUE atau FALSE, karena Google mengisi FALSE di 1.000 baris dan baris kosong terbaca berisi. Sudah dicek di Google asli, semua tab data sekarang kosong kecuali Kategori.
Sheet test dan versi di `sisain-dev` sudah diperbarui. Pemilik mengganti nama file dan memindahkannya ke luar folder Sisain, dan file itu tetap terbaca lengkap dari ID yang tersimpan, tanpa file baru.
Belum selesai: putus di tengah baru teruji dengan Google tiruan.
Perlu diketahui sesi berikutnya: validasi TRUE atau FALSE tidak punya dropdown. Hanya `TRUE` dan `FALSE` yang diterima, tidak termasuk `BENAR` atau `1`.

### 2026-12-27, Claude Code (kode 1c)
Selesai: template Sheet dari kode (9 tab data dan Dashboard), pembuatan bertahap yang bisa dilanjutkan, kunci per pengguna, layar progres, gagal, dan selesai.
Bukti: typecheck, lint, dan `npm test` (17 test) lulus. `npm run test:e2e` lulus 36 dari 36 di WebKit dengan Google tiruan, termasuk lima permintaan bersamaan, jawaban yang hilang setelah file jadi, izin dicabut, dan isolasi dua akun. Test yang rawan balapan diulang sampai 36 kali tanpa gagal. Template juga dijalankan langsung ke Google Sheets asli di akun test: semua tab, dropdown, dan validasi diterima. File ujinya sudah dihapus.
Belum selesai: migrasi `sheet_setup` belum dijalankan, jadi alur lewat app dengan Google asli belum diuji. Branch ini tidak bisa dipakai dengan database development sebelum migrasi itu jalan.
Perlu diketahui sesi berikutnya: Google menolak dropdown yang merujuk tab yang belum dibuat, jadi semua tab dibuat lebih dulu dalam batch. Rumus validasi ditulis tanpa pemisah argumen karena pemisahnya mengikuti locale. Kolom item di tab Rencana dan kolom tab Rencana Bersama belum ada, karena baru ditentukan di tahap 4 dan 5. Tombol "Akun Google" di layar Sheet sudah jadi hanya sementara sampai "Isi saldo awal" ada di 1d.

### 2026-12-27, Claude Code (deploy 1b)
Selesai: 1b di-deploy ke `https://sisain-dev.vercel.app` dengan rahasia dan callback Google terpasang. Koneksi Drive dari uji sebelumnya dihapus dari database development.
Bukti: penolakan akun berbeda terbukti dengan Google asli di Safari Mac lewat `localhost`. Log menunjukkan callback berakhir di `drive=akun-beda`, dan tidak ada koneksi yang tersimpan.
Bukti iPhone 13: pemilik menghubungkan Drive dari ikon Home Screen dan mengirim screenshot berstatus Tersambung. Log dan database mencatat login pukul 19.36 dan koneksi pukul 19.37, dan token yang tersimpan berhasil dipakai meminta akses `drive.file`.
Belum selesai: menghubungkan Drive dari Safari iPhone tidak diuji terpisah. Pembatasan permintaan belum ada.
Perlu diketahui sesi berikutnya: callback baru di Google Cloud sempat ditolak dengan `redirect_uri_mismatch` di iPhone, lalu diterima sekitar 20 menit kemudian tanpa perubahan. Akun yang tidak terdaftar di Test users kemungkinan ditolak Google dengan `403 access_denied` sebelum kembali ke app.

### 2026-12-27, Claude Code (uji 1b dengan Google asli)
Selesai: migrasi `google_connections` di Supabase development, dan uji koneksi Drive di komputer.
Bukti: test RLS lulus 6 dari 6 di Postgres project itu. Pemilik menghubungkan dua akun lewat Safari, dan akun kedua masih melihat layar Hubungkan saat akun pertama sudah tersambung. Token keduanya tersimpan terenkripsi, bisa dibuka untuk pemiliknya, dan gagal dibuka dengan ID akun lain. Token akun kedua berhasil dipakai meminta akses baru dengan scope `drive.file`, `openid`, dan email. Pembatalan izin kembali dengan pesan yang benar tanpa menyimpan koneksi.
Belum selesai: penolakan akun berbeda baru diuji dengan Google tiruan. Uji iPhone 13 belum dilakukan.
Perlu diketahui sesi berikutnya: PKCE terbukti diterima Google untuk client tipe Web. Salah satu akun yang tersambung bukan akun khusus test, jadi putuskan dulu sebelum 1c membuat file di Drive. Tombol "Back to safety" di peringatan Google tidak kembali ke app.

### 2026-12-27, Claude Code (kode 1b)
Selesai: layar Hubungkan Google Drive, OAuth server dengan state dan PKCE, refresh token terenkripsi AES-256-GCM yang terikat ke ID pengguna, pemeriksaan akun Google harus sama dengan akun login, dan status koneksi di Akun Google.
Bukti: typecheck, lint, dan `npm test` (8 test) lulus. `npm run test:e2e` lulus 22 dari 22 di WebKit memakai Supabase dan Google tiruan, termasuk batal, akun berbeda, izin tidak dicentang, state palsu, dan isolasi dua akun. Tidak ada rahasia di bundle browser.
Belum selesai: migrasi `google_connections` dan test RLS-nya belum dijalankan. Uji dengan Google asli belum dilakukan.
Perlu diketahui sesi berikutnya: dokumentasi Google untuk client tipe Web tidak menyebut PKCE, jadi dukungannya perlu dibuktikan saat uji asli. Setelah tersambung, `/app` sementara menuju `/app/akun` sampai 1c. Koneksi berstatus `disconnected` sementara menampilkan layar Hubungkan, layar Google terputus dibuat di 1e. `TEST_GOOGLE_URL` hanya untuk test dan diabaikan di Vercel. Pembatasan permintaan belum ada.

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
