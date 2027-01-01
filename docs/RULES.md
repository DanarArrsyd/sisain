# Aturan uang

Sumber kebenaran untuk semua perhitungan. Kode ada di `src/domain/` dan wajib lulus angka uji di bawah. Perubahan aturan butuh persetujuan pemilik produk. Semua aturan berlaku per pengguna, di Sheet miliknya sendiri.

## Prinsip

1. Uang adalah integer rupiah. Tidak ada float di mana pun.
2. Tanggal memakai zona waktu profil pengguna (misalnya `Asia/Jakarta` atau `Asia/Makassar`) dengan format simpan `YYYY-MM-DD`.
3. Pengeluaran dihitung saat dibelanjakan, bukan saat utangnya dibayar.
4. Memindahkan uang, membayar pokok utang, dan menyisihkan uang bukan pengeluaran.
5. Setiap transaksi punya ID unik yang dibuat sekali dan tidak pernah berubah.

## Akun

| Tipe | Contoh | Arti saldo |
| --- | --- | --- |
| `bank`, `tunai`, `ewallet` | M-Banking, Cash, GoPay | Uang yang ada (likuid) |
| `utang` | Paylater, Utang teman | Negatif berarti masih berutang |
| `piutang` | Piutang teman | Positif berarti orang lain berutang |
| `titipan` | Titipan Rencana | Negatif berarti uang orang lain yang dipegang pengguna |
| `dititip` | Dana di orang lain | Positif berarti uang pengguna yang dipegang peserta Rencana lain. Tidak termasuk uang likuid |

QRIS dan Debit adalah metode bayar, bukan akun. Keduanya memotong akun bank.

- Cash memotong akun `tunai`, QRIS dan Debit memotong akun `bank`, E-wallet memotong akun `ewallet`. Kalau akun yang cocok lebih dari satu, pengguna memilihnya.
- "Uang yang ada" = jumlah saldo semua akun `bank`, `tunai`, dan `ewallet`, termasuk yang "ikut dihitung"-nya FALSE.
- Transaksi bertanggal sebelum tanggal saldo awal akunnya, atau sesudah hari ini, ditolak di app dan ditandai salah di Sheet. Saldo awal sudah memuat uang sebelum tanggal itu.
- Belanja dan tarik tunai yang melebihi saldo tetap diterima, dan saldo akunnya menjadi negatif. App hanya mencatat uang yang sudah berpindah.

## Jenis transaksi

| Jenis | Akun asal | Akun tujuan | Pengeluaran |
| --- | --- | --- | --- |
| `Masuk` | kosong | bertambah | 0 |
| `Keluar` | berkurang | kosong | bertambah |
| `Pindah` | berkurang | bertambah | 0 |
| `Refund` | kosong | bertambah | berkurang di kategori asal |
| `Sisih` | tetap | tetap | 0, dana Rencana bertambah |
| `Lepas` | tetap | tetap | 0, dana Rencana berkurang |

Nominal selalu positif. Arahnya ditentukan oleh jenis dan akun.

## Kejadian ke transaksi

Kejadian dengan lebih dari satu baris memakai nilai `grup` yang sama dan ditulis sekaligus. Kalau satu baris gagal, semuanya gagal.

| Kejadian | Baris yang ditulis |
| --- | --- |
| Tarik tunai | `Pindah` M-Banking ke Cash, `Keluar` kategori "Biaya admin" kalau ada |
| Belanja biasa | `Keluar` dari akun yang dipakai |
| Uang masuk | `Masuk` ke akun yang dipilih |
| Pindah antar akun sendiri | `Pindah`, ditambah `Keluar` kategori "Biaya admin" dari akun asal kalau ada |
| Tambah akun | Tidak ada baris. Saldonya menjadi saldo awal, bertanggal hari itu |
| Bayar tagihan | `Keluar` kategori tagihannya, `kaitan` ke tagihan dan bulannya |
| Beli pakai Paylater | `Keluar` dari akun Paylater, ditambah jadwal di tab Cicilan |
| Bayar cicilan | `Pindah` pokok M-Banking ke Paylater, `Keluar` biaya kategori "Biaya admin" |
| Nalangin | `Keluar` jatah sendiri, `Pindah` sisanya ke Piutang |
| Piutang dibayar | `Pindah` Piutang ke akun penerima |
| Ditalangin | `Keluar` jatah sendiri dari akun Utang teman |
| Bayar utang ke teman | `Pindah` akun bayar ke Utang teman |
| Refund | `Refund` ke akun belanja asalnya, dengan kategori yang sama dan `kaitan` ke belanja itu |
| Refund belanja Paylater | `Refund` ke akun Paylater |
| Cocokkan saldo, uang asli kurang | `Keluar` kategori "Tidak tercatat" |
| Cocokkan saldo, uang asli lebih | `Masuk` kategori "Tidak tercatat" |
| Menerima titipan | `Pindah` Titipan ke akun penerima |
| Menitip ke orang lain | `Pindah` akun bayar ke Dana di orang lain, dan `Lepas` sebesar bagian yang diambil dari dana yang sudah disisihkan |
| Orang lain membayar vendor memakai titipan pengguna | `Keluar` dari Dana di orang lain, sebesar bagian pengguna |
| Menyetor dan memegang sendiri | `Sisih`. Tidak ada baris di Sheet orang lain |
| Membayar vendor Rencana | `Pindah` ke Titipan sampai titipan Rencana itu habis, sisanya `Keluar` |

Dana Rencana yang dipegang sendiri = `Sisih` - `Lepas` - `Keluar` dari akun likuid yang terkait Rencana itu, minimal 0.

## Ubah dan hapus

- Yang diubah atau dihapus selalu satu kejadian utuh, termasuk biaya adminnya. ID barisnya tidak berubah.
- Jenis tidak bisa diganti. Hapus, lalu catat lagi.
- App hanya mengubah yang bisa diwakili form-nya: belanja, uang masuk, dan pindah dengan paling banyak satu "Biaya admin", semuanya di akun `bank`, `tunai`, atau `ewallet`. Selain itu diubah di Google Sheet.
- Baris yang punya `kaitan` tidak bisa diubah atau dihapus dari app, kecuali pembayaran tagihan. Pembayaran tagihan bisa dihapus, tetapi tidak bisa diubah.
- Baris tanpa jam tetap tanpa jam.

## Periode

- Periode dimulai pada tanggal transaksi `Masuk` kategori Gaji dengan `mulai_periode` = TRUE. Nilai awalnya TRUE dan bisa dimatikan untuk gaji susulan.
- Gaji yang diketik di Sheet dengan `mulai_periode` kosong dianggap TRUE. FALSE harus ditulis.
- Bonus dan THR tidak memulai periode.
- Periode lama berakhir sehari sebelum periode baru. Periode pertama dimulai pada tanggal saldo awal.
- Perkiraan gajian berikutnya: akhir bulan terdekat yang jaraknya minimal 15 hari dari tanggal gaji. Pengguna bisa mengubahnya.
- Kalau perkiraan sudah lewat tanpa gaji baru, periode tetap berjalan dan app menanyakan apakah gaji sudah masuk.
- Budget mulai dari nol di setiap periode. Sisa budget tidak dibawa.
- Hanya `Masuk` kategori Gaji yang bisa memulai periode. Centang di baris lain diabaikan. Dua gaji pemula di tanggal yang sama tetap satu periode.
- Perkiraan gajian hanya berubah saat gaji pemula dicatat atau tanggalnya diubah pengguna. Gaji susulan, gaji bertanggal sebelum periode yang sedang berjalan, serta ubah dan hapus gaji tidak mengubahnya.

Contoh periode dengan saldo awal 1 Des 2026 dan hari ini 10 Feb 2027. Setiap baris melanjutkan baris sebelumnya.

| Gaji yang tercatat | Periode |
| --- | --- |
| Belum ada | 1 Des sampai sekarang |
| 28 Des, mulai | 1 Des sampai 27 Des, 28 Des sampai sekarang |
| 5 Jan, susulan | Tidak berubah |
| 2 Feb, mulai (terlambat dari 31 Jan) | 1 Des sampai 27 Des, 28 Des sampai 1 Feb, 2 Feb sampai sekarang |
| Yang 2 Feb diubah ke 29 Jan (lebih awal) | 1 Des sampai 27 Des, 28 Des sampai 28 Jan, 29 Jan sampai sekarang |
| Yang 28 Des dihapus | 1 Des sampai 28 Jan, 29 Jan sampai sekarang |

Perkiraan gajian berikutnya menurut tanggal gajinya:

| Tanggal gaji | Perkiraan berikutnya |
| --- | --- |
| 2026-12-28 | 2027-01-31 |
| 2026-12-31 | 2027-01-31 |
| 2027-01-02 | 2027-01-31 |
| 2027-01-16 | 2027-01-31 |
| 2027-01-17 | 2027-02-28 |

## Kewajiban

- Lunas atau belum dihitung dari transaksi yang `kaitan`-nya menunjuk ke kewajiban itu. Menghapus pembayarannya membuat kewajiban itu belum dibayar lagi. Kolom `status` dan `sisa` di Sheet hanya tampilan yang diisi app.
- Tagihan berulang jatuh tempo tiap bulan di tanggal yang sama. Tanggal yang tidak ada di bulan itu menjadi akhir bulan. Tagihan yang tidak berulang hanya jatuh tempo sekali.
- Nominal tagihan bisa diubah saat membayar. Nominal cicilan tetap.
- Jatuh tempo pertama tagihan berulang adalah tanggal terdekat mulai hari ini. Yang jatuh sebelum tanggal saldo awal paling lama tidak ditagih.
- Satu pembayaran melunasi satu bulan tagihan, berapa pun nominalnya. Bulan yang terlewat tetap ditagih sendiri-sendiri. Tagihan yang tidak berulang lunas dengan satu pembayaran.
- "Belum dibayar sebelum gajian" = tagihan yang sudah lewat, ditambah yang jatuh tempo sebelum perkiraan gajian. Yang jatuh tepat di hari gajian tidak masuk. Yang jatuh tempo hari ini selalu masuk, juga saat perkiraan gajian hari ini atau sudah lewat. Tanpa perkiraan gajian, batasnya akhir bulan ini.
- Menghentikan tagihan mengisi `aktif` dengan FALSE. Semua yang belum dibayar tidak lagi ditagih, dan pembayaran lama tetap ada.
- Berulang atau tidaknya tagihan tidak bisa diganti dari app. Hentikan, lalu tambah lagi.
- Tagihan yang diketik di Sheet: `kategori` kosong berarti Tagihan, sedangkan `berulang` dan `aktif` kosong berarti TRUE.
- Akun Paylater, Piutang teman, dan Utang teman dibuat saat pertama dipakai, dengan saldo awal 0 dan tanggal saldo awal yang sama dengan akun paling lama.
- Belanja Paylater yang cicilannya sudah dibayar baru bisa dihapus setelah pembayarannya dihapus.

## Aman dipakai hari ini

```
dana_bebas = saldo likuid
           - titipan orang lain
           - dana Rencana yang dipegang sendiri
           - jatah Rencana periode ini yang belum disisihkan
           - tagihan, cicilan, dan utang yang belum dibayar
             dan jatuh tempo sebelum perkiraan gajian atau hari ini

sisa_hari    = max(1, perkiraan_gajian - hari_ini)
jatah_harian = floor((dana_bebas + belanja_harian_hari_ini) / sisa_hari)
aman_dipakai = jatah_harian - belanja_harian_hari_ini
```

- Yang sudah lewat jatuh tempo dan belum dibayar tetap dipotong.
- Utang ke teman tanpa jatuh tempo juga dipotong.
- Piutang tidak dihitung sebagai uang yang tersedia.
- Tanpa perkiraan gajian, angka ini tidak dihitung. Beranda menampilkan "Uang yang ada" dan mengajak mengisi tanggalnya.
- `belanja_harian_hari_ini` = `Keluar` hari ini dari akun likuid yang ikut dihitung, tanpa `kaitan` ke tagihan, cicilan, atau Rencana.
- Akun dengan "ikut dihitung" = FALSE tidak masuk saldo likuid di rumus ini.
- Kalau `dana_bebas` negatif, tampilkan jumlah kekurangannya, bukan jatah negatif.

| Saldo likuid | Kewajiban | Jatah Rencana | Sisa hari | Belanja hari ini | Hasil |
| --- | --- | --- | --- | --- | --- |
| 4.000.000 | 900.000 | 1.000.000 | 14 | 0 | 150.000 |
| 3.960.000 | 900.000 | 1.000.000 | 14 | 40.000 | 110.000 |
| 1.000.000 | 1.200.000 | 0 | 5 | 0 | Kurang 200.000 |

- Kalau `dana_bebas` cukup tetapi `aman_dipakai` negatif, tampilkan jumlah yang lewat dari jatah hari ini.

Lanjutan dari baris 3 angka uji berurutan: uang 2.935.000, belanja hari ini 65.000, hari ini 27 Des 2026, dan perkiraan gajian 10 Jan 2027. Setiap baris melanjutkan baris sebelumnya.

| Kejadian | Dana bebas | Hasil |
| --- | --- | --- |
| Belum ada tagihan | 2.935.000 | Aman 149.285 |
| Tambah Internet 150.000, tanggal 8 | 2.785.000 | Aman 138.571 |
| Tambah GoPay 500.000, tidak ikut dihitung | 2.785.000 | Aman 138.571 |
| Belanja 20.000 pakai GoPay | 2.785.000 | Aman 138.571 |
| Belanja 150.000 pakai Cash | 2.635.000 | Lewat 11.429 |
| Bayar Internet 150.000 dari M-Banking | 2.635.000 | Lewat 11.429 |
| Perkiraan gajian diubah ke 28 Des | 2.635.000 | Aman 2.635.000 |
| Tambah tagihan 3.000.000, jatuh tempo hari ini | -365.000 | Kurang 365.000 |

Saat gajian tiba atau sudah lewat, dengan uang 1.000.000, tagihan 300.000 yang jatuh tempo hari ini, dan belum ada belanja:

| Perkiraan gajian | Hari ini | Hasil |
| --- | --- | --- |
| 2027-01-10 | 2027-01-12 | Aman 700.000 |
| 2027-01-12 | 2027-01-12 | Aman 700.000 |

## Riwayat

- Total Keluar = `Keluar` - `Refund`. Total Masuk = `Masuk`. `Pindah`, `Sisih`, dan `Lepas` tidak masuk total mana pun.
- Total di atas daftar mengikuti rentang, akun, kategori, dan pencarian, tetapi tidak berubah oleh pilihan jenis. Total harian mengikuti semua filter, termasuk jenis.
- `Refund` ikut di pilihan Keluar, karena mengurangi total Keluar. `Sisih` dan `Lepas` hanya tampil di Semua.
- `Pindah` tampil netral tanpa tanda. Kalau salah satu akunnya sedang dipilih, tampilkan `-` untuk akun asal dan `+` untuk akun tujuan.
- Saldo berjalan dihitung dari semua transaksi akun itu, bukan dari hasil filter. Hanya tampil saat tepat satu akun dipilih.
- Baris dengan `grup` dan tanggal yang sama, misalnya bayar cicilan dan biayanya, tampil sebagai satu kejadian dan dirinci di detail. Nominalnya dari baris `Pindah`, biayanya disebut di keterangan, dan saldo berjalannya sudah setelah semua baris. Beranda memakai tampilan yang sama.
- Jenis, akun, dan kategori menyaring per baris, jadi biaya admin bisa tampil sendiri di pilihan Keluar. Pencarian berlaku untuk satu kejadian utuh, berdasarkan nama, kategori, dan catatan.
- Urutan: tanggal terbaru, lalu jam terbaru, lalu baris yang lebih bawah di Sheet. Baris dari Sheet tanpa jam diletakkan paling bawah di harinya.
- Saldo berjalan baris paling baru harus sama dengan saldo akun di Beranda.

## Laporan PDF

- Semua angka memakai fungsi yang sama dengan Riwayat. Template PDF tidak menghitung uang sendiri.
- **Ringkasan:** `sisa = total Masuk - total Keluar`. Kalau negatif, tulis "Keluar lebih besar" dengan selisihnya.
- Perbandingan memakai rentang sebelumnya dengan jenis yang sama: bulan lalu atau periode gajian lalu. Untuk tanggal pilihan sendiri, atau kalau data sebelumnya tidak lengkap, bagian ini tidak ditampilkan.
- Budget hanya tampil untuk rentang periode gajian, karena budget berlaku per periode.
- Pengeluaran per kategori sudah dikurangi refund. Jumlah semua kategori harus sama dengan total Keluar.
- Saldo per akun adalah saldo di akhir rentang, atau saat laporan dibuat kalau rentangnya masih berjalan.
- **Mutasi:** urutan dari tanggal paling lama, kebalikan dari Riwayat.
- Saldo awal, saldo berjalan, dan saldo akhir hanya tampil saat tepat satu akun dipilih dan jenisnya Semua. Kalau jenis disaring, baris tidak bisa dijumlahkan ke saldo.
- Pemeriksaan sebelum PDF dibuat: `saldo awal + Masuk - Keluar + Pindah masuk - Pindah keluar = saldo akhir`. Kalau tidak cocok, laporan tidak dibuat dan masalahnya dijelaskan.
- Untuk satu akun, Pindah masuk dan Pindah keluar ditulis terpisah. Yang nilainya 0 tidak ditampilkan.
- Baris Sheet yang bermasalah tidak dihitung, dan jumlahnya ditulis di laporan.

| Contoh | Saldo awal | Masuk | Keluar | Pindah keluar | Saldo akhir |
| --- | --- | --- | --- | --- | --- |
| Mutasi M-Banking di `design/laporan/` | 5.350.000 | 150.000 | 2.540.000 | 500.000 | 2.460.000 |

## Angka uji berurutan

Mulai dari M-Banking 3.000.000 dan akun lain 0. Setiap baris melanjutkan baris sebelumnya.

| No. | Kejadian | M-Banking | Cash | Paylater | Piutang | Titipan | Total keluar | Dana Rencana |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Tarik tunai 500.000 | 2.500.000 | 500.000 | 0 | 0 | 0 | 0 | 0 |
| 2 | Makan 25.000, Cash | 2.500.000 | 475.000 | 0 | 0 | 0 | 25.000 | 0 |
| 3 | Makan 40.000, QRIS | 2.460.000 | 475.000 | 0 | 0 | 0 | 65.000 | 0 |
| 4 | Sepatu 600.000, Paylater 3x | 2.460.000 | 475.000 | -600.000 | 0 | 0 | 665.000 | 0 |
| 5 | Bayar cicilan 210.000 (biaya 10.000) | 2.250.000 | 475.000 | -400.000 | 0 | 0 | 675.000 | 0 |
| 6 | Nalangin 200.000, jatah sendiri 50.000 | 2.050.000 | 475.000 | -400.000 | 150.000 | 0 | 725.000 | 0 |
| 7 | Piutang 150.000 dibayar | 2.200.000 | 475.000 | -400.000 | 0 | 0 | 725.000 | 0 |
| 8 | Refund sepatu 100.000 ke Paylater | 2.200.000 | 475.000 | -300.000 | 0 | 0 | 625.000 | 0 |
| 9 | Setoran anggota 1.000.000 | 3.200.000 | 475.000 | -300.000 | 0 | -1.000.000 | 625.000 | 0 |
| 10 | Sisihkan 500.000 ke Rencana yang sama | 3.200.000 | 475.000 | -300.000 | 0 | -1.000.000 | 625.000 | 500.000 |
| 11 | Bayar vendor 1.200.000 dari Rencana | 2.000.000 | 475.000 | -300.000 | 0 | 0 | 825.000 | 300.000 |

**Pemeriksaan:** jumlah semua saldo akun = saldo awal + total `Masuk` - total keluar bersih. Di baris 11: 2.175.000 = 3.000.000 - 825.000.

### Lanjutan dari baris 3: akun, uang masuk, dan penyesuaian

Mulai dari M-Banking 2.460.000 dan Cash 475.000. Setiap baris melanjutkan baris sebelumnya.

| Kejadian | M-Banking | Cash | GoPay | Total keluar | Total masuk |
| --- | --- | --- | --- | --- | --- |
| Tambah GoPay, saldo 250.000 | 2.460.000 | 475.000 | 250.000 | 65.000 | 0 |
| Jualan 150.000 ke M-Banking | 2.610.000 | 475.000 | 250.000 | 65.000 | 150.000 |
| Pindah 100.000 ke GoPay, biaya 1.000 | 2.509.000 | 475.000 | 350.000 | 66.000 | 150.000 |
| Cocokkan Cash, uang asli 450.000 | 2.509.000 | 450.000 | 350.000 | 91.000 | 150.000 |
| Cocokkan GoPay, uang asli 360.000 | 2.509.000 | 450.000 | 360.000 | 91.000 | 160.000 |

### Lanjutan dari baris 3: ubah dan hapus

Mulai dari M-Banking 2.460.000, Cash 475.000, dan total keluar 65.000. Setiap baris melanjutkan baris sebelumnya.

| Kejadian | M-Banking | Cash | Total keluar |
| --- | --- | --- | --- |
| Makan QRIS 40.000 diubah ke 45.000 | 2.455.000 | 475.000 | 70.000 |
| Makan itu dipindah ke Cash | 2.500.000 | 430.000 | 70.000 |
| Tarik tunai 500.000 diberi biaya 6.500 | 2.493.500 | 430.000 | 76.500 |
| Tarik tunai itu dihapus beserta biayanya | 3.000.000 | -70.000 | 70.000 |

### Lanjutan dari baris 3: tagihan

Mulai dari M-Banking 2.460.000, Cash 475.000, dan total keluar 65.000. Hari ini 27 Des 2026 dan perkiraan gajian 10 Jan 2027. Setiap baris melanjutkan baris sebelumnya.

| Kejadian | M-Banking | Cash | Total keluar | Belum dibayar sebelum gajian |
| --- | --- | --- | --- | --- |
| Tambah Internet 150.000, tanggal 8 | 2.460.000 | 475.000 | 65.000 | 150.000 |
| Tambah Kuota HP 65.000, tanggal 9 | 2.460.000 | 475.000 | 65.000 | 215.000 |
| Tambah Kos 800.000, tanggal 10 | 2.460.000 | 475.000 | 65.000 | 215.000 |
| Bayar Internet 155.000 dari M-Banking | 2.305.000 | 475.000 | 220.000 | 65.000 |
| Bayar Kuota HP dari Cash | 2.305.000 | 410.000 | 285.000 | 0 |
| Hapus pembayaran Internet | 2.460.000 | 410.000 | 130.000 | 150.000 |

| Tagihan dibuat | Setiap tanggal | Jatuh tempo |
| --- | --- | --- |
| 2027-02-05 | 31 | 2027-02-28, 2027-03-31, 2027-04-30 |
| 2027-01-08 | 8 | 2027-01-08, 2027-02-08 |
| 2027-01-09 | 8 | 2027-02-08, 2027-03-08 |

## Rencana bersama

Setiap Rencana punya buku catatan sendiri dengan tiga jenis entri.

| Entri | Isi | Efek ke total dana |
| --- | --- | --- |
| `setor` | Penyetor, pemegang, nominal | Bertambah |
| `pindah` | Penyetor asal, pemegang lama, pemegang baru, nominal | Tetap |
| `bayar` | Pembayar, item, nominal | Berkurang |

1. Entri langsung sah kalau dicatat oleh pemegang yang menerima dana. Selain itu, statusnya menunggu sampai pemegang itu mengonfirmasi.
2. Hanya entri sah yang masuk total dan bisa dibelanjakan. `pindah` yang menunggu masih dihitung di pemegang lama, tetapi tidak bisa dibelanjakan.
3. Memindahkan dana yang sudah disetor memakai `pindah`, bukan `setor` baru, supaya total tidak dobel.
4. Pembayaran memotong dana yang dipegang pembayar: titipan orang lain dulu, mulai dari yang paling lama, lalu uangnya sendiri.
5. Kalau dana yang dipegang kurang, kekurangannya otomatis dicatat sebagai `setor` baru dari pembayar.
6. Koreksi memakai entri pembatalan. Entri lama tidak diubah dan tidak dihapus.
7. Orang tanpa akun app bisa menjadi penyetor, tetapi tidak bisa menjadi pemegang.

### Dampak ke Sheet pribadi

- Aturan ini berlaku sama untuk setiap peserta yang punya tracker. Peserta tanpa tracker hanya tercatat di Rencana.
- Tindakan orang lain tidak pernah langsung mengubah akun likuid seseorang. Kalau A mencatat uang diterima dari B, B memilih akun asalnya dulu sebelum baris ditulis di Sheet B.
- Satu pengecualian: pembayaran vendor oleh A memakai titipan B langsung ditulis di Sheet B, karena hanya menyentuh akun Dana di orang lain dan tidak bisa melebihi saldonya.
- Uang yang dititip langsung mengurangi saldo penitip saat dicatat. Kalau penerima menolak, seluruh grup barisnya dibatalkan.

### Angka uji Rencana bersama

A dan B sama-sama punya tracker. Saldo awal M-Banking A 10.000.000 dan B 8.000.000, akun lain 0. Semua entri sudah sah.

| No. | Kejadian | Total dana | Dipegang A | Dipegang B |
| --- | --- | --- | --- | --- |
| 1 | A menyisihkan 5.000.000 | 5.000.000 | 5.000.000 | 0 |
| 2 | B menyetor 4.000.000, dipegang sendiri | 9.000.000 | 5.000.000 | 4.000.000 |
| 3 | B menitip 1.000.000 uang baru ke A | 10.000.000 | 6.000.000 | 4.000.000 |
| 4 | A membayar DP 2.000.000 | 8.000.000 | 4.000.000 | 4.000.000 |
| 5 | A memindahkan 1.500.000 ke B | 8.000.000 | 2.500.000 | 5.500.000 |
| 6 | B membayar vendor 2.000.000 | 6.000.000 | 2.500.000 | 3.500.000 |
| 7 | B mencatat setoran orang tua 1.000.000 yang dia pegang | 7.000.000 | 2.500.000 | 4.500.000 |

**Sheet A**

| No. | M-Banking | Titipan | Dana di orang lain | Total keluar | Dana Rencana dipegang sendiri | Dana bebas |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 10.000.000 | 0 | 0 | 0 | 5.000.000 | 5.000.000 |
| 2 | 10.000.000 | 0 | 0 | 0 | 5.000.000 | 5.000.000 |
| 3 | 11.000.000 | -1.000.000 | 0 | 0 | 5.000.000 | 5.000.000 |
| 4 | 9.000.000 | 0 | 0 | 1.000.000 | 4.000.000 | 5.000.000 |
| 5 | 7.500.000 | 0 | 1.500.000 | 1.000.000 | 2.500.000 | 5.000.000 |
| 6 | 7.500.000 | 0 | 0 | 2.500.000 | 2.500.000 | 5.000.000 |
| 7 | 7.500.000 | 0 | 0 | 2.500.000 | 2.500.000 | 5.000.000 |

**Sheet B**

| No. | M-Banking | Titipan | Dana di orang lain | Total keluar | Dana Rencana dipegang sendiri | Dana bebas |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 8.000.000 | 0 | 0 | 0 | 0 | 8.000.000 |
| 2 | 8.000.000 | 0 | 0 | 0 | 4.000.000 | 4.000.000 |
| 3 | 7.000.000 | 0 | 1.000.000 | 0 | 4.000.000 | 3.000.000 |
| 4 | 7.000.000 | 0 | 0 | 1.000.000 | 4.000.000 | 3.000.000 |
| 5 | 8.500.000 | -1.500.000 | 0 | 1.000.000 | 4.000.000 | 3.000.000 |
| 6 | 6.500.000 | 0 | 0 | 1.500.000 | 3.500.000 | 3.000.000 |
| 7 | 7.500.000 | -1.000.000 | 0 | 1.500.000 | 3.500.000 | 3.000.000 |

"Dipegang" = dana Rencana dipegang sendiri + titipan orang lain. Dana bebas di sini belum dipotong tagihan.

## Kasus tepi yang wajib punya test

- Titipan yang ditolak mengembalikan saldo dan dana Rencana penitip.
- Pembayaran yang melebihi dana yang dipegang menambah setoran pembayar.
- Dua pembayaran bersamaan tidak bisa memakai dana yang sama.
- Pergantian hari dan periode mengikuti zona waktu pengguna, bukan zona waktu server.
- Refund lebih besar dari belanja asalnya ditolak.
- Refund mengurangi pokok cicilan yang belum dibayar, mulai dari cicilan paling akhir.
- Pembulatan pokok dan biaya cicilan: selisihnya masuk cicilan terakhir.
- Baris berstatus salah di Sheet tidak dihitung dan jumlahnya dilaporkan ke app.
- Mengubah atau menghapus baris Gaji menghitung ulang periode.
- Transaksi bertanggal mundur masuk ke periode sesuai tanggalnya.
