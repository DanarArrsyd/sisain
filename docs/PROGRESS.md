# Progress

Dibaca di awal sesi dan diperbarui di akhir sesi oleh agent mana pun.

**Tahap aktif:** 3. Kewajiban dan periode. Pembagian potongannya disetujui 2027-01-01.
**Langkah berikutnya:** 3c sudah dibangun di branch `feat/3c-aman-dipakai`. PR 16 terbuka dan versi ini sudah di-deploy ke `sisain-dev`. Tunggu hasil uji pemilik di iPhone 13 dengan Google asli.
**Terhambat oleh:** tidak ada. Pada 2026-12-27 pemilik menetapkan akun Google dari tahap 1 sebagai akun test, dan akun itu tidak akan dipakai untuk transaksi asli.

## Tahap

| Tahap | Status | Bukti |
| --- | --- | --- |
| 1. Akun dan Sheet otomatis | Selesai 2026-12-27 | Tabel potongan dan catatan sesi di bawah |
| 2. Input harian | Selesai 2027-01-01 | Tabel potongan, bukti kriteria, dan catatan sesi di bawah |
| 3. Kewajiban dan periode | Berjalan | |
| 4. Rencana pribadi dan Dashboard | Belum mulai | |
| 5. Rencana bersama | Belum mulai | |
| 6. Siap dibuka ke umum | Belum mulai | |

## Potongan tahap 3

| Potongan | Isi | Status |
| --- | --- | --- |
| 3a | Gaji, mulai periode, perkiraan gajian, rentang Periode gajian di Riwayat | Selesai, di-merge lewat PR 14. Diuji pemilik dengan Google asli dan iPhone 13. Isolasi dua akun baru terbukti dengan Google tiruan |
| 3b | Tagihan rutin dan menu Tagihan. Skema Sheet naik ke versi 2 | Selesai, di-merge lewat PR 15. Diuji pemilik dengan Google asli dan iPhone 13. Isolasi dua akun baru terbukti dengan Google tiruan |
| 3c | Aman dipakai hari ini, "Ikut dihitung", dan ucapan Si Sisa | Dibangun dan di-deploy, PR 16 belum di-merge. Baru terbukti dengan Google tiruan |
| 3d | Paylater dan cicilan | Belum mulai |
| 3e | Patungan, utang, dan piutang | Belum mulai |
| 3f | Refund | Belum mulai |
| 3g | Kategori dan budget | Belum mulai |

Keputusan yang disetujui bersama pembagian ini, selain yang sudah masuk `docs/RULES.md` dan `docs/ARCHITECTURE.md`:

- Refund memilih belanja asalnya. Kategori dan akunnya terisi sendiri.
- Layar yang belum punya gambar disusun dari pola yang sudah disetujui, dan disebut di rencana potongannya: ubah atau hentikan tagihan, catat utang manual, Beranda tanpa perkiraan gajian, dan tagihan setelah gajian.
- Gaji, Paylater, patungan, refund, dan bayar kewajiban butuh internet.
- Tempat menu Rencana di navigasi dikosongkan sampai tahap 4, supaya koin Catat tetap di tengah.
- Mengganti nama kategori ikut mengganti namanya di transaksi dan tagihan lewat `findReplace` milik Google Sheets.
- Warna garis budget, `lime` menurut dokumen atau biru menurut gambar, diputuskan di rencana 3g.

## Potongan tahap 2

| Potongan | Isi | Status |
| --- | --- | --- |
| 2a | Beranda dari Sheet, navigasi, baris bermasalah, Lainnya | Selesai. Diuji pemilik dengan Google asli dan di iPhone 13. Isolasi dua akun baru terbukti dengan Google tiruan |
| 2b | Catat belanja dan tarik tunai | Selesai, di-merge lewat PR 7. Diuji pemilik dengan Google asli dan iPhone 13. Isolasi dua akun baru terbukti dengan Google tiruan |
| 2c | Offline untuk belanja dan tarik tunai | Selesai, di-merge lewat PR 9. Satu catatan offline dari iPhone 13 terkirim ke Google asli. Beberapa catatan sekaligus dan tarik tunai offline baru terbukti dengan Google tiruan |
| 2d | Uang masuk, pindah, tambah akun, cocokkan saldo | Selesai, di-merge lewat PR 10. Diuji pemilik dengan Google asli dan iPhone 13. Belanja dengan e-wallet dan isolasi dua akun baru terbukti dengan Google tiruan |
| 2e | Riwayat dan filter | Selesai, di-merge lewat PR 11. Diuji pemilik dengan Google asli dan iPhone 13. Isolasi dua akun baru terbukti dengan Google tiruan |
| 2f | Detail, ubah, hapus, konflik | Selesai, di-merge lewat PR 12. Diuji pemilik dengan Google asli dan iPhone 13. Konflik saat menghapus dan isolasi dua akun baru terbukti dengan Google tiruan |

Bukti kriteria tahap 2. Semuanya lulus dengan Google tiruan. Kolom terakhir adalah yang diuji pemilik di Google asli:

| Kriteria | Google asli |
| --- | --- |
| Angka uji sama di Sheet dan `src/domain/` | Tiap kejadian sudah dicoba, tetapi bukan urutan angka yang persis sama |
| Belanja, tarik tunai, uang masuk, cocokkan saldo | Sesuai menurut pemilik, dan penyimpanannya ada di log |
| Riwayat, filter, dan saldo berjalan | Sesuai menurut pemilik. Log tidak bisa membuktikan filter |
| Catatan offline yang dikirim dua kali tetap satu baris | Belum. Baru satu catatan offline yang terkirim, dan hanya sekali |
| Baris diketik atau di-paste mendapat ID, baris salah ditandai | Pengisian ID dan tanda salah sesuai. Baris salinan dengan ID yang sama baru terbukti di test unit |
| Edit, sortir, dan hapus di Sheet | Sesuai menurut pemilik |

Belum terbukti dengan Google asli, tetapi bukan kriteria tahap 2: belanja dengan e-wallet, konflik saat menghapus, dan isolasi dua akun untuk fitur tahap 2.

Keputusan yang disetujui bersama rencana, selain yang sudah masuk `docs/RULES.md`:

- Kategori kosong saat form belanja dibuka, dan cara bayar mengikuti belanja terakhir.
- Form menunggu 5 detik sebelum catatan dianggap tersimpan di HP. Catatan yang belum terkirim bertahan saat sesi habis sendiri, dan yang ditolak ditangani di Perlu dicek.
- Uang masuk dan pindah bisa dicatat offline. Akun untuk Cocokkan saldo dipilih di dalam form.
- "Ikut dihitung" disembunyikan sampai tahap 3, dan akun baru ditulis `TRUE`.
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

### 2027-01-01, Claude Code (kode 3c)
Selesai: Aman dipakai hari ini di Beranda beserta keadaan kurang, jatah terlewati, gajian lewat, dan belum ada perkiraan. Layar Tercatat setelah belanja, Perkiraan gajian, dan Tagihan memakai hitungan yang sama. Akun baru bisa tidak ikut dihitung, dan ucapan Si Sisa berganti sendiri.
Bukti: typecheck, lint, dan `npm test` (146 test) lulus. Dari 246 test alur di WebKit dengan Google tiruan, 244 lulus dalam satu putaran. Dua yang gagal adalah satu test saldo awal di dua ukuran layar, yang masih mengharapkan "Uang yang ada" walaupun perkiraan gajiannya diisi. Harapannya diperbarui, lalu file itu beserta test 3c dan gaji lulus 38 dari 38. Angka uji di `docs/RULES.md` dijalankan di `src/domain/` dan lewat app. Screenshot 390 dan 360 dibandingkan dengan gambar acuan. `npm audit` tanpa temuan.
Di-deploy ke `sisain-dev` dari commit `85fdd55`. Di versi live, route penyimpanan menjawab 401 tanpa sesi dan 403 dari situs lain.
Belum selesai: belum dicoba dengan Google asli maupun iPhone 13.
Keputusan pemilik: tagihan yang jatuh tempo hari ini selalu dipotong, belanja dari akun yang tidak ikut dihitung tidak mengurangi jatah, dan daftar Hari ini tetap tampil saat dana kurang.
Beda dari gambar: daftar Hari ini di keadaan kurang, dan pilihan Paylater di Tambah akun menunggu 3d. Tanpa gambar: Beranda saat jatah terlewati, ajakan mengisi perkiraan gajian, serta kurang dan gajian lewat sekaligus.
Batasan: cicilan, utang, titipan, dan dana Rencana belum memotong angkanya. "Ikut dihitung" untuk akun lama hanya bisa diubah di Sheet. Saat gajian lewat, sisa hari dihitung 1, jadi semua dana bebas menjadi jatah hari ini.
Perlu diketahui sesi berikutnya: perhitungan dan ucapan ada di `src/domain/safe-to-spend.ts`. Kewajiban baru di 3d dan 3e ditambahkan ke `due` di sana. Di test alur, Beranda berjudul "Uang yang ada" hanya kalau perkiraan gajian kosong.

### 2027-01-01, Claude Code (kode 3b)
Selesai: layar Tagihan dengan Sudah lewat, Perlu dibayar, Beres, dan Setelah gajian, lalu tambah, ubah, hentikan, dan bayar tagihan. Beranda menampilkan tagihan terdekat, dan pembayaran tagihan bisa dihapus dari detail transaksi. Sheet versi 1 naik ke versi 2 saat tagihan pertama disimpan.
Bukti: typecheck, lint, dan `npm test` (139 test) lulus. Dari 234 test alur di WebKit dengan Google tiruan, 230 lulus dalam satu putaran. Empat yang gagal adalah dua test di dua ukuran layar, karena email test tagihan sama dengan email di file lain. Emailnya dibedakan, lalu ketiga file yang terdampak lulus 42 dari 42. Angka uji tagihan di `docs/RULES.md` dijalankan di `src/domain/` dan lewat app. Screenshot 390 dan 360 dibandingkan dengan gambar acuan. `npm audit` tanpa temuan.
Migrasi di Google asli: diuji di satu file sementara di akun test, dibuat dari template versi 1 dan diberi satu kolom milik pengguna. Kolom baru masuk di kanannya, isi lama tetap, dropdown dan format terpasang, migrasi ulang tidak menulis apa pun, dan kode versi lama masih bisa membacanya. File itu sudah dipindahkan ke Sampah.
Di-deploy ke `sisain-dev` dari commit `81c498e`. Di versi live, kedua route baru menjawab 401 tanpa sesi dan 403 dari situs lain.
Uji pemilik: semua 13 langkah dinyatakan sesuai. Log pukul 13.05 sampai 13.11 mencatat tiga tagihan baru, dua pembayaran, satu penghapusan, dua perubahan (ubah dan hentikan), lalu satu pembayaran setelah kembali online. Semuanya berstatus 200 tanpa error, dan urutannya cocok dengan langkah uji. Layar Perkiraan gajian dibuka, tetapi tidak ada penyimpanan di log, jadi kemungkinan tanggalnya memang sudah 31 Jan dari uji 3a.
Belum selesai: isolasi dua akun baru terbukti dengan Google tiruan. Log tidak memuat nominal, percobaan bayar saat offline, atau isi Sheet, jadi ketiganya berdasarkan pernyataan pemilik. Agent tidak melihat layar iPhone.
Beda dari gambar: Si Sisa dan kalimat jatah harian menunggu 3c, cicilan menunggu 3d, lembar bayar punya kolom Nominal dan baris Jatuh tempo, form Tambah menyebut jatuh tempo pertama, dan keterangan Berulang tertulis "setiap bulan" sesuai aturan. Tanpa gambar: Ubah tagihan, dialog Hentikan, Setelah gajian, dan pesan setelah membayar.
Perlu diketahui sesi berikutnya: perhitungan ada di `src/domain/bills.ts`, dan `billsNow` bisa dipakai lagi untuk Aman dipakai di 3c. Kolom baru di `schema.ts` diberi `since`, sehingga tidak dianggap hilang di Sheet lama. `migrateBills` hanya untuk tab Tagihan. Tab Tagihan sekarang wajib ada.

### 2027-01-01, Claude Code (kode 3a)
Selesai: Gaji di Uang masuk dengan "Mulai periode baru" dan perkiraan gajian, layar Perkiraan gajian di Lainnya, rentang Periode gajian di Riwayat, serta ubah dan hapus gaji. Pembagian tahap 3 dan aturannya sudah masuk dokumen.
Bukti: typecheck, lint, dan `npm test` (121 test) lulus. `npm run test:e2e` lulus 218 dari 218 di WebKit dengan Google tiruan. Tabel periode di `docs/RULES.md` dijalankan di `src/domain/`, dan urutan yang sama dengan tanggal lain dijalankan lewat app, lalu cocok di Riwayat, tab Transaksi, dan `_meta`. Screenshot 390 dan 360 dibandingkan dengan gambar acuan. `npm audit` tanpa temuan.
Di-deploy ke `sisain-dev` dari commit `4dc3105`. Di versi live, route barunya menjawab 401 tanpa sesi dan 403 dari situs lain.
Uji pemilik: semua langkah dinyatakan sesuai. Log pukul 01.01 sampai 01.05 mencatat dua penyimpanan perkiraan, dua penyimpanan catatan, satu perubahan, dan satu penghapusan, semuanya berstatus 200 tanpa error. Urutannya cocok dengan langkah gaji, susulan, ubah, lalu hapus.
Gaji yang diketik di Sheet tanpa menyentuh kotak `mulai_periode` memunculkan periode baru, menurut pemilik. Log mencatat Sheet dibaca ulang pukul 01.08.03, lalu Riwayat dibuka pukul 01.08.22.
Belum selesai: isolasi dua akun dan gaji tanpa internet baru terbukti dengan Google tiruan. Agent tidak melihat isi Sheet maupun layar iPhone.
Beda dari gambar: Refund disembunyikan sampai 3f, kalimat "Aman dipakai" di layar perkiraan disembunyikan sampai 3c, dan form Gaji tetap punya tanggal serta catatan.
Perlu diketahui sesi berikutnya: periode dihitung di `src/domain/period.ts`. Gaji memakai jenis catatan `salary` dan `submitNow`, jadi tidak masuk antrean. `Ledger` memuat `nextPayday`, dan data lama di HP dilengkapi di `snapshot-store.ts`. Gaji ketikan yang sudah ada di Sheet sekarang ikut memulai periode. `SwitchRow` bisa dipakai lagi di 3b dan 3c.

### 2027-01-01, Claude Code (kode 2f)
Selesai: detail transaksi dari Riwayat dan Beranda, ubah belanja, uang masuk, dan pindah beserta biayanya, hapus satu kejadian utuh, serta lembar konflik.
Bukti: typecheck, lint, dan `npm test` (112 test) lulus. Dari 206 test alur di WebKit dengan Google tiruan, 204 lulus dalam satu putaran. Dua yang gagal adalah satu test tarik tunai di dua ukuran layar, karena baris "Tarik tunai" di Beranda sekarang juga berupa tautan. Pencariannya diperjelas, lalu `e2e/entry.spec.ts` diulang dan lulus semua. Angka uji ubah dan hapus di `docs/RULES.md` dijalankan lewat app, lalu cocok di Beranda, Riwayat, dan Sheet. Diuji juga: Sheet yang disortir sebelum menyimpan, konflik, baris yang hilang atau menjadi salah, jawaban yang hilang, kiriman ulang, dan dua akun. Screenshot 390 dan 360 dibandingkan dengan gambar acuan. `npm audit` tanpa temuan.
Di-deploy ke `sisain-dev` dari commit `dfa5f27`. Di versi live, kedua route baru menjawab 401 tanpa sesi dan 403 dari situs lain.
Uji pemilik: semua langkah dinyatakan sesuai. Log pukul 00.22 sampai 00.28 mencatat dua penyimpanan, lima perubahan, dan satu penghapusan yang berstatus 200, tanpa error. Satu perubahan dijawab 409 pukul 00.28.02, lalu berhasil 16 detik kemudian, sesuai dengan konflik yang diselesaikan lewat lembar pilihan. Uji pertama belum memuat hapus dan konflik, jadi keduanya diulang pemilik.
Belum selesai: konflik saat menghapus tidak ada di log, dan isolasi dua akun baru terbukti dengan Google tiruan. Agent tidak melihat isi Sheet, sehingga baris yang terhapus dengan benar, format, dropdown, dan rumus yang tetap utuh berdasarkan pernyataan pemilik.
Batasan: kalau Sheet disortir tepat di antara pembacaan dan penulisan, baris yang salah bisa kena. App mendeteksinya setelah menulis dan memperingatkan, tetapi tidak memulihkannya sendiri. Kalau internet putus saat Beranda sudah terbuka, sentuhan pertama ke baris transaksi membuka Riwayat, bukan detailnya.
Beda dari gambar: Paylater disembunyikan sampai tahap 3, pemilih tanggal memakai tulisan bawaan HP, dan lembar konflik menyebut kolom lain yang berbeda.
Perlu diketahui sesi berikutnya: ubah dan hapus lewat `src/server/sheet/edit-entry.ts`, dan aturan bisa atau tidaknya diubah ada di `draftOf`. Tahap 3 perlu memperluasnya untuk Gaji, Refund, Paylater, dan patungan. Isi form belanja, uang masuk, dan pindah sekarang dipakai bersama untuk mencatat dan mengubah.

### 2026-12-31, Claude Code (kode 2e)
Selesai: Riwayat per bulan dengan total, pilihan jenis, saldo berjalan per akun, dan lembar filter berisi pencarian, tanggal, akun, serta kategori. Pintu masuknya dari Beranda, Lainnya, serta Akun dan saldo. Riwayat bisa dibuka offline. Baris dengan `grup` yang sama tampil sebagai satu kejadian, juga di Beranda.
Bukti: typecheck, lint, dan `npm test` (100 test) lulus. Dari 190 test alur di WebKit dengan Google tiruan, 188 lulus dalam satu putaran. Dua yang gagal adalah satu test offline di dua ukuran layar, yang masih menghitung tarik tunai dan biayanya sebagai dua baris. Harapannya disesuaikan dengan rencana. Putaran ulang test offline dan Riwayat sempat gagal 10 dari 30 karena melewati batas 30 detik saat komputer sibuk, lalu lulus 30 dari 30 dengan 3 worker. Screenshot 390 dan 360 dibandingkan dengan gambar acuan. `npm audit` tanpa temuan.
Di-deploy ke `sisain-dev` dari commit `1dc035a`. Tanpa sesi, `/app/riwayat` berakhir di layar masuk dan `/api/sheet/ledger` menjawab 401 di versi live.
Uji pemilik: semua langkah di iPhone 13 dinyatakan sesuai, termasuk keyboard, pemilih tanggal, gulir, dan mode pesawat. Log pukul 23.48 sampai 23.50 mencatat dua pembacaan Sheet, beberapa pembukaan Riwayat, dan satu penyimpanan, semuanya berstatus 200 tanpa error.
Belum selesai: log tidak bisa membuktikan filter, karena dihitung di HP, dan belum memuat jejak uji mode pesawat. Agent tidak melihat isi Sheet maupun layar iPhone. Isolasi dua akun baru terbukti dengan Google tiruan.
Batasan: kalau internet putus saat Beranda sudah terbuka, sentuhan pertama ke baris akun membuka Riwayat tanpa akun terpilih, karena halamannya dimuat ulang dan filter hanya ada di memori. Sentuhan berikutnya normal.
Beda dari gambar: tanpa PDF dan Periode gajian, navigasi tiga posisi, panah bulan tetap ada saat bulannya kosong, serta pencarian dan kategori ditambahkan di lembar filter. Tinggi pilihan di lembar filter 48px, mengikuti dokumen.
Perlu diketahui sesi berikutnya: perhitungan Riwayat ada di `src/domain/history.ts` dan bisa dipakai lagi untuk PDF di tahap 4. `TransactionRow` sekarang menerima satu kejadian. Link ke Riwayat wajib memanggil `startHistory`, supaya filter lama tidak terbawa. Test alur sebaiknya tidak dijalankan melewati tengah malam WIB, karena tanggalnya dihitung sekali di awal.

### 2026-12-31, Claude Code (kode 2d)
Selesai: uang masuk, pindah antar akun, Akun dan saldo, tambah akun, cocokkan saldo, dan "Tambah akun lain" di saldo awal. Lainnya bisa dibuka offline.
Bukti: typecheck, lint, dan `npm test` (89 test) lulus. `npm run test:e2e` lulus 178 dari 178 di WebKit dengan Google tiruan. Angka uji lanjutan di `docs/RULES.md` dijalankan berurutan lewat app, lalu cocok di Beranda dan di Sheet. Screenshot 390 dan 360 dibandingkan dengan gambar acuan. `npm audit` tanpa temuan.
Di-deploy ke `sisain-dev` dari commit `1c7042d`.
Uji pemilik: semua langkah dinyatakan sesuai, termasuk dropdown akun di tab Transaksi yang mengenali akun baru. Log pukul 15.35 sampai 15.37 mencatat dua penambahan akun dan tiga catatan, semuanya berstatus 200. Urutan halamannya cocok dengan uang masuk, pindah, lalu cocokkan saldo, tetapi log tidak menyebut jenis catatannya.
Belum selesai: agent tidak melihat isi Sheet maupun layar iPhone. Belanja dengan e-wallet dan isolasi dua akun baru terbukti dengan Google tiruan.
Beda dari gambar: kolom Akun di Cocokkan saldo, "Tanggal dan jam" di Uang masuk, dan baris akun tanpa panah sampai Riwayat ada di 2e. Gaji, Refund, Paylater, utang, dan "Ikut dihitung" menyusul di tahap 3.
Perlu diketahui sesi berikutnya: penulisan baru ke Sheet memakai `changeLedger`. Form yang bergantung pada saldo terbaru memakai `submitOnline`, sedangkan pencatatan biasa memakai `submitEntry`.

### 2026-12-31, Claude Code (kode 2c)
Selesai: antrean di HP untuk belanja dan tarik tunai, app yang terbuka tanpa internet lewat service worker, tanda "Belum terkirim", penanganan catatan yang ditolak, dan pertanyaan sebelum keluar.
Bukti: typecheck, lint, dan `npm test` (81 test) lulus. `npm run test:e2e` lulus 162 dari 162 di WebKit dengan Google tiruan, termasuk app yang ditutup dan dibuka tanpa internet, dua tab, jawaban yang hilang, sesi habis, dan isi cache service worker. Screenshot 390 dan 360 dibandingkan dengan `beranda-offline.png`. `npm audit` tanpa temuan.
Perbaikan: test menemukan catatan kedua saat offline selalu menunggu 5 detik, karena form-nya tidak dikabari saat antrean berhenti.
Di-deploy ke `sisain-dev` dari commit `5e004b7`. Di versi live, service worker terpasang dan halaman offline terbuka di WebKit tanpa login.
Uji pemilik: semua langkah mode pesawat dinyatakan sesuai. Log mencatat mode offline terpasang pukul 07.21, tidak ada permintaan sampai app dibuka online pukul 07.31, lalu satu catatan dari antrean terkirim dengan status 200 dua detik kemudian.
Belum selesai: pemilik memang hanya membuat satu catatan saat mode pesawat, jadi urutan beberapa catatan dan tarik tunai offline ke Google asli baru terbukti dengan Google tiruan. Agent tidak melihat isi Sheet maupun layar iPhone. Kalau sinyal sangat lemah tetapi tidak putus, pembukaan app tetap menunggu server sampai browser menyerah.
Perlu diketahui sesi berikutnya: database di HP naik ke versi 2 lewat `src/offline/database.ts`. Service worker dimatikan di semua test kecuali `e2e/offline.spec.ts`. Layar tanpa gambar acuan: catatan ditolak, butuh internet, dan dialog keluar.

### 2026-12-27, Claude Code (perbaikan tab lama)
Selesai: PR 7 di-merge. Pemeriksaan pemilik form dipindahkan ke `actionRoute`, jadi berlaku untuk saldo awal, zona waktu, pemulihan, pembuatan Sheet, dan putuskan Google Drive.
Bukti: test lebih dulu membuktikan saldo awal akun lama tertulis ke Sheet akun baru, dan sekarang ditolak. Typecheck, lint, dan 77 test unit lulus. Dari 144 test alur, 142 lulus. Dua yang gagal karena email test yang sama dipakai dua kali, lalu lulus setelah emailnya dibedakan.
Di-deploy ke `sisain-dev` dari commit `4ad7743` dan masuk `main` lewat PR 8. Tanpa sesi, tujuh route yang memakai `actionRoute` menjawab 401 di versi live.
Belum selesai: pergantian akun di tab lama belum dicoba dengan Google asli.
Perlu diketahui sesi berikutnya: route baru otomatis terlindungi kalau memakai `actionRoute`, dan komponennya wajib mengirim lewat `postAs`.

### 2026-12-27, Claude Code (kode 2b)
Selesai: koin Catat, form belanja, form tarik tunai dengan biaya admin, layar Tercatat, dan penulisan ke tab Transaksi lewat `/api/sheet/entry`.
Bukti: typecheck, lint, dan `npm test` (77 test) lulus. `npm run test:e2e` lulus di WebKit dengan Google tiruan. Mencakup angka uji baris 1 sampai 3 lewat app, lima kiriman bersamaan, jawaban Google yang hilang, gagal lalu disimpan lagi, dan isolasi dua akun. Screenshot 390 dan 360 dibandingkan dengan gambar acuan. `npm audit` tanpa temuan.
Perbaikan: review keamanan menemukan form di tab lama bisa menulis ke Sheet akun yang baru masuk. Sudah direproduksi dengan test, lalu ditutup dan di-deploy dari commit `f0d660f`. Dari 138 test alur, 137 lulus dalam satu putaran. Satu test "Google lambat" melewati batas waktu saat komputer sibuk, lalu lulus 16 dari 16 saat diulang, dan batas waktunya dilonggarkan.
Belum selesai: saat itu route lain belum memeriksa pemilik form seperti ini, lihat catatan di atas. Agent tidak melihat isi Sheet asli maupun layar iPhone. Isolasi dua akun baru terbukti dengan Google tiruan.
Uji dengan Google asli: pemilik menyatakan semua langkah sesuai, yaitu keyboard, tombol simpan, belanja Cash dan QRIS, detail, tarik tunai dengan biaya admin, isi Sheet, dan saldo di Beranda. Log mencatat tiga penyimpanan pukul 22.59 sampai 23.00, semuanya berstatus 200 dan tanpa error.
Beda dari gambar: pemilih tanggal memakai tulisan bawaan HP, kategori belum terpilih saat form dibuka, dan Tarik tunai selebar layar sampai Uang masuk ada di 2d.
Perlu diketahui sesi berikutnya: isian diperiksa `checkEntry` di HP dan di server, jadi jenis catatan baru ditambahkan di sana. Form memakai data di memori lewat `useSavedLedger`, jadi membuka `/app/catat` langsung akan kembali ke Beranda. Antrean 2c bisa memakai ulang `Entry` beserta ID-nya.

### 2026-12-27, Claude Code (uji 2a dengan Google asli dan ikon memuat)
Selesai: 2a di-deploy ke `sisain-dev` dari commit `5c93743` dan diuji pemilik. Atas permintaan pemilik, ditambah ikon Sisain yang terisi dari kosong sampai penuh warna saat pindah halaman dan mengambil data.
Bukti: pemilik menyatakan semua langkah uji sesuai: saldo, pengisian ID, baris salah ditandai, sortir, hapus, dan iPhone 13. Log mencatat lima pembacaan Sheet dari pemilik, semuanya berstatus 200. Untuk ikon memuat: typecheck, lint, dan `npm test` (62 test) lulus, `npm run test:e2e` lulus 96 dari 96 di WebKit dengan Google tiruan, dan screenshot di 390 dan 360 sudah dilihat.
Belum selesai: agent tidak melihat isi Sheet asli maupun screenshot iPhone dari uji 2a. Isolasi dua akun di 2a baru terbukti dengan Google tiruan.
Susulan: atas masukan pemilik, ikon sekarang selalu terisi penuh sebelum isi halaman naik dari bawah. `npm run test:e2e` lulus 108 dari 108, termasuk pencatatan isian ikon per frame. Saldo besar di Beranda juga tidak lagi menyentuh tepi kanan di layar sempit. Sudah di-deploy dari commit `8fd5ba5`, dan pemilik menyatakan hasilnya pas di iPhone 13.
Perlu diketahui sesi berikutnya: isi halaman dibungkus `AfterLoading`, supaya menunggu ikon penuh. Setiap halaman baru di `src/app/app/` perlu `loading.tsx` dengan judul yang sama. Tanpa itu, yang tampil adalah layar memuat umum. Karena halamannya sekarang dikirim bertahap, halaman tanpa sesi bisa dialihkan dengan status 200 atau 307. API tetap menjawab 401.

Format:

```
### YYYY-MM-DD, nama agent
Selesai:
Bukti: perintah dan hasilnya
Belum selesai:
Perlu diketahui sesi berikutnya:
```
