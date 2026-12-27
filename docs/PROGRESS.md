# Progress

Dibaca di awal sesi dan diperbarui di akhir sesi oleh agent mana pun.

**Tahap aktif:** 2. Input harian. Rencana disetujui 2026-12-27.
**Langkah berikutnya:** merge PR 7 setelah disetujui, lalu tulis rencana 2c. Ringkasan serah terima ada di `docs/HANDOFF.md`.
**Terhambat oleh:** tidak ada. Pada 2026-12-27 pemilik menetapkan akun Google dari tahap 1 sebagai akun test, dan akun itu tidak akan dipakai untuk transaksi asli.

## Tahap

| Tahap | Status | Bukti |
| --- | --- | --- |
| 1. Akun dan Sheet otomatis | Selesai 2026-12-27 | Tabel potongan dan catatan sesi di bawah |
| 2. Input harian | Berjalan | |
| 3. Kewajiban dan periode | Belum mulai | |
| 4. Rencana pribadi dan Dashboard | Belum mulai | |
| 5. Rencana bersama | Belum mulai | |
| 6. Siap dibuka ke umum | Belum mulai | |

## Potongan tahap 2

| Potongan | Isi | Status |
| --- | --- | --- |
| 2a | Beranda dari Sheet, navigasi, baris bermasalah, Lainnya | Selesai. Diuji pemilik dengan Google asli dan di iPhone 13. Isolasi dua akun baru terbukti dengan Google tiruan |
| 2b | Catat belanja dan tarik tunai | Kode selesai di PR 7 yang belum di-merge. Diuji pemilik dengan Google asli dan iPhone 13. Isolasi dua akun baru terbukti dengan Google tiruan |
| 2c | Offline untuk belanja dan tarik tunai | Belum mulai |
| 2d | Uang masuk, pindah, tambah akun, cocokkan saldo | Belum mulai |
| 2e | Riwayat dan filter | Belum mulai |
| 2f | Detail, ubah, hapus, konflik | Belum mulai |

Keputusan yang disetujui bersama rencana, selain yang sudah masuk `docs/RULES.md`:

- Kategori kosong saat form belanja dibuka, dan cara bayar mengikuti belanja terakhir.
- Tarik tunai juga memakai layar Tercatat, dengan saldo Cash sebagai angka besarnya.
- Kategori bawaan ditambah "Biaya admin" (keluar) dan "Bonus" (masuk). "Bensin" di gambar tetap kategori Transport.
- Filter Riwayat mengikuti dokumen: ditambah pencarian dan kategori yang tidak ada di gambar.
- Gaji, Refund, dan rentang "Periode gajian" disembunyikan sampai tahap 3. Gaji sebelum itu diketik langsung di Sheet.
- Tombol dan menu yang potongannya belum jadi tidak ditampilkan.

## Potongan tahap 1

| Potongan | Isi | Status |
| --- | --- | --- |
| 1a | Login Google, sesi, manifest | Selesai. Login asli lulus di komputer dan iPhone 13 |
| 1b | Hubungkan Google Drive | Selesai. Terbukti dengan Google asli di komputer dan iPhone 13 |
| 1c | Folder dan Sheet otomatis | Selesai. Terbukti dengan Google asli, kecuali putus di tengah yang baru diuji dengan Google tiruan |
| 1d | Saldo awal | Selesai. Terbukti dari iPhone 13 ke Sheet asli |
| 1e | Pemulihan dan Akun Google | Selesai. Terbukti dengan Google asli, kecuali layar Sheet terhapus permanen |

Belum teruji dengan Google asli, tetapi lulus dengan Google tiruan:

- Pembuatan Sheet yang putus di tengah lalu dilanjutkan.
- Layar Sheet terhapus permanen dan pembuatan Sheet pengganti.
- Menghubungkan Drive dari Safari di iPhone. Yang terbukti adalah Safari di Mac dan ikon Home Screen di iPhone 13.

Dibawa ke tahap berikutnya:

- Pembatasan jumlah permintaan belum ada. Wajib sebelum tahap 6.
- Mengganti zona waktu belum mengubah zona waktu di Sheet. Putuskan sebelum rumus Dashboard dibuat di tahap 4.
- "Tambah akun lain" di layar saldo awal ditampilkan saat layarnya dibuat di tahap 2.
- `/app` menuju Akun Google sampai Beranda dibuat di tahap 2.

Keputusan yang disetujui bersama rencana:

- Perkiraan gajian disimpan di tab `_meta`.
- Sampai Beranda ada di tahap 2, saldo awal dan "Nanti saja" menuju Akun Google. Layar itu mendapat keadaan "Belum tersambung".
- "Tambah akun lain" disembunyikan sampai tahap 2.
- Kategori bawaan. Keluar: Makan, Transport, Belanja, Kos, Tagihan, Tidak tercatat. Masuk: Gaji, Jualan, Tidak tercatat.
- Tab Dashboard di tahap 1 hanya berisi susunan. Rumus dan grafiknya di tahap 4.
- "Hapus akun" dan link ketentuan disembunyikan sampai tahap 6.

## Catatan sesi

Terbaru di atas. Simpan 10 catatan terakhir, sisanya hapus karena riwayat ada di Git.

### 2026-12-27, Claude Code (kode 2b)
Selesai: koin Catat, form belanja, form tarik tunai dengan biaya admin, layar Tercatat, dan penulisan ke tab Transaksi lewat `/api/sheet/entry`.
Bukti: typecheck, lint, dan `npm test` (77 test) lulus. `npm run test:e2e` lulus di WebKit dengan Google tiruan. Mencakup angka uji baris 1 sampai 3 lewat app, lima kiriman bersamaan, jawaban Google yang hilang, gagal lalu disimpan lagi, dan isolasi dua akun. Screenshot 390 dan 360 dibandingkan dengan gambar acuan. `npm audit` tanpa temuan.
Perbaikan: review keamanan menemukan form di tab lama bisa menulis ke Sheet akun yang baru masuk. Sudah direproduksi dengan test, lalu ditutup dan di-deploy dari commit `f0d660f`. Dari 138 test alur, 137 lulus dalam satu putaran. Satu test "Google lambat" melewati batas waktu saat komputer sibuk, lalu lulus 16 dari 16 saat diulang, dan batas waktunya dilonggarkan.
Belum selesai: route saldo awal, zona waktu, dan pemulihan belum memeriksa pemilik form seperti ini. Agent tidak melihat isi Sheet asli maupun layar iPhone. Isolasi dua akun baru terbukti dengan Google tiruan.
Uji dengan Google asli: pemilik menyatakan semua langkah sesuai, yaitu keyboard, tombol simpan, belanja Cash dan QRIS, detail, tarik tunai dengan biaya admin, isi Sheet, dan saldo di Beranda. Log mencatat tiga penyimpanan pukul 22.59 sampai 23.00, semuanya berstatus 200 dan tanpa error.
Beda dari gambar: pemilih tanggal memakai tulisan bawaan HP, kategori belum terpilih saat form dibuka, dan Tarik tunai selebar layar sampai Uang masuk ada di 2d.
Perlu diketahui sesi berikutnya: isian diperiksa `checkEntry` di HP dan di server, jadi jenis catatan baru ditambahkan di sana. Form memakai data di memori lewat `useSavedLedger`, jadi membuka `/app/catat` langsung akan kembali ke Beranda. Antrean 2c bisa memakai ulang `Entry` beserta ID-nya.

### 2026-12-27, Claude Code (uji 2a dengan Google asli dan ikon memuat)
Selesai: 2a di-deploy ke `sisain-dev` dari commit `5c93743` dan diuji pemilik. Atas permintaan pemilik, ditambah ikon Sisain yang terisi dari kosong sampai penuh warna saat pindah halaman dan mengambil data.
Bukti: pemilik menyatakan semua langkah uji sesuai: saldo, pengisian ID, baris salah ditandai, sortir, hapus, dan iPhone 13. Log mencatat lima pembacaan Sheet dari pemilik, semuanya berstatus 200. Untuk ikon memuat: typecheck, lint, dan `npm test` (62 test) lulus, `npm run test:e2e` lulus 96 dari 96 di WebKit dengan Google tiruan, dan screenshot di 390 dan 360 sudah dilihat.
Belum selesai: agent tidak melihat isi Sheet asli maupun screenshot iPhone dari uji 2a. Isolasi dua akun di 2a baru terbukti dengan Google tiruan.
Susulan: atas masukan pemilik, ikon sekarang selalu terisi penuh sebelum isi halaman naik dari bawah. `npm run test:e2e` lulus 108 dari 108, termasuk pencatatan isian ikon per frame. Saldo besar di Beranda juga tidak lagi menyentuh tepi kanan di layar sempit. Sudah di-deploy dari commit `8fd5ba5`, dan pemilik menyatakan hasilnya pas di iPhone 13.
Perlu diketahui sesi berikutnya: isi halaman dibungkus `AfterLoading`, supaya menunggu ikon penuh. Setiap halaman baru di `src/app/app/` perlu `loading.tsx` dengan judul yang sama. Tanpa itu, yang tampil adalah layar memuat umum. Karena halamannya sekarang dikirim bertahap, halaman tanpa sesi bisa dialihkan dengan status 200 atau 307. API tetap menjawab 401.

### 2026-12-27, Claude Code (kode 2a)
Selesai: perhitungan saldo dan pemeriksaan baris di `src/domain/`, pembacaan Sheet yang mengisi ID dan menandai baris salah, Beranda, navigasi bawah, Lainnya, dan layar Perlu dicek. Data terakhir disimpan di IndexedDB per pengguna dan dihapus saat keluar.
Bukti: typecheck, lint, dan `npm test` (62 test) lulus. `npm run test:e2e` lulus 92 dari 92 di WebKit dengan Google tiruan. Angka uji baris 1 sampai 3 di `docs/RULES.md` cocok di `src/domain/` dan di Beranda.
Perbaikan: review keamanan menemukan data akun lain bisa tersimpan atas nama akun yang salah kalau sesi berganti di tab lain, dan data tertinggal di HP kalau sesi habis. Review susulan menemukan hal yang sama untuk jawaban gagal dan untuk pembacaan yang masih berjalan saat keluar di tab lain. Keempatnya direproduksi dengan test, lalu ditutup.
Belum selesai: belum diuji dengan Google asli, karena akun yang ada bukan akun khusus test. Belum di-deploy.
Perlu diketahui sesi berikutnya: `/app` sekarang membuka Beranda, dan status Sampah, terhapus, atau terputus datang dari `/api/sheet/ledger`. Transaksi yang ditambah lewat app harus memanggil `reload` dari `useLedger`. Nomor baris hanya dipakai di dalam kunci, langsung setelah pembacaan. Judul belanja di daftar memakai kategori, dan catatannya masuk keterangan. Sheet yang dibuat sebelum 2a belum punya kategori "Biaya admin" dan "Bonus".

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

Format:

```
### YYYY-MM-DD, nama agent
Selesai:
Bukti: perintah dan hasilnya
Belum selesai:
Perlu diketahui sesi berikutnya:
```
