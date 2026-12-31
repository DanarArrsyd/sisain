# PRD: Sisain V1

**Status: Disetujui, 27 Desember 2026.** Termasuk perubahan ke banyak pengguna. Perubahan cakupan setelah ini butuh persetujuan pemilik produk (Danar).

## Masalah

Orang membayar dari banyak jalur: cash hasil tarik tunai, QRIS, debit, dan Paylater. Tarik tunai sering terlihat seperti pengeluaran, belanja Paylater baru terasa bulan depan, dan uang untuk rencana besar tercampur dengan uang harian. Banyak yang sudah terbiasa mengolah data di spreadsheet dan ingin datanya tetap di sana.

## Hasil yang dicari

- Pengguna baru bisa mencatat belanja pertamanya tanpa menyiapkan spreadsheet sendiri.
- Mencatat belanja selesai dalam sekitar 5 detik.
- Saldo di app cocok dengan uang asli.
- Pengguna tahu berapa yang aman dipakai hari ini.
- Data pribadi berada di Google Drive pengguna sendiri dan bebas diedit.
- Rencana bisa diisi bersama tanpa membuka keuangan pribadi siapa pun.

## Pengguna

| Peran | Akses |
| --- | --- |
| Pengguna | Siapa pun yang login Google. Punya tracker dan Sheet sendiri |
| Pemilik Rencana | Pengguna yang membuat Rencana. Mengundang dan mengeluarkan orang |
| Anggota Rencana | Menyetor, memegang dana, mengonfirmasi titipan yang diterima, dan membayar vendor dari dana yang dipegang |
| Pemantau Rencana | Hanya melihat Rencana yang diundang |

Orang yang diundang bisa memakai Rencana saja tanpa membuat tracker. Penyetor yang tidak memakai app dicatat sebagai nama saja dan tidak bisa memegang dana.

## Cakupan V1

### Akun dan Google Sheet

- Login dengan Google.
- Setelah pengguna menghubungkan Google Drive, app membuat folder `Sisain` dan spreadsheet `Keuangan <nama depan>` di Drive miliknya.
- App hanya bisa menyentuh file yang dibuatnya.
- Pengisian awal: saldo tiap akun, perkiraan gajian, dan budget. Budget boleh dilewati.
- Tombol untuk membuka Sheet, memutus koneksi Google, dan menghapus akun.
- Dashboard di Sheet berisi arus kas, budget vs aktual, tren, saldo, utang, piutang, dan progres Rencana.

### Pencatatan harian

- **Belanja:** nominal, kategori, cara bayar (Cash, QRIS, Debit, E-wallet, Paylater). Tanggal otomatis hari ini, cara bayar mengikuti pilihan terakhir.
- **Tarik tunai:** nominal dan biaya admin. Memindahkan uang, bukan pengeluaran.
- **Uang masuk:** termasuk Gaji, yang memulai periode baru.
- **Top up, refund, dan cocokkan saldo.**
- **Nalangin dan ditalangin:** hanya jatah sendiri yang menjadi pengeluaran.
- Belanja dan tarik tunai bisa dicatat saat offline.

### Riwayat

Daftar semua transaksi seperti mutasi M-Banking.

- Dikelompokkan per tanggal, terbaru di atas, dengan total keluar atau masuk per hari.
- Rentang: per bulan, periode gajian, atau tanggal pilihan sendiri.
- Filter: jenis (Keluar, Masuk, Pindah), akun, dan kategori. Bisa dicari berdasarkan nama atau catatan.
- Saat satu akun dipilih, setiap baris menampilkan saldo akun setelah transaksi itu.
- Menyentuh baris membuka detail untuk mengubah atau menghapus transaksi.

### Lainnya

Pintu ke semua yang bukan pekerjaan harian: Laporan PDF, Riwayat, Google Sheet, akun dan saldo, kategori dan budget, perkiraan gajian, pasang di HP, bantuan, privasi, dan akun Google. Isi menu yang fiturnya belum jadi tidak ditampilkan.

### Laporan PDF

- **Ringkasan:** masuk, keluar, dan sisanya, perbandingan dengan periode lalu, pengeluaran per kategori dibanding budget, 5 pengeluaran terbesar, dan saldo semua akun. Selalu mencakup semua akun dan semua jenis.
- **Mutasi:** daftar transaksi dengan filter jenis dan akun. Memilih satu akun menambahkan saldo awal, saldo berjalan, dan saldo akhir.
- Rentang: per bulan, periode gajian, atau tanggal pilihan sendiri. Pilihan awal Ringkasan adalah periode gajian, dan Mutasi per bulan.
- Bisa dibuka dari Lainnya, atau dari Riwayat dengan filter yang sedang aktif.
- PDF dibuat di HP, tidak dikirim ke server dan tidak disimpan oleh Sisain. Pengguna membagikan atau menyimpannya lewat menu Bagikan di HP.

### Kewajiban

- Tagihan rutin yang muncul tiap periode sebagai belum dibayar.
- Cicilan Paylater dengan tenor, nominal, dan jatuh tempo.
- Utang dan piutang per orang.

### Aman dipakai hari ini

Angka utama di layar depan. Rumusnya di `docs/RULES.md`.

### Budget

Per kategori, per periode, berlaku dari cara bayar mana pun.

### Rencana

- **Tabungan:** target dan tenggat.
- **Iuran:** nominal rutin dan siapa yang sudah bayar.
- **Event:** item, estimasi, DP, pelunasan, dan jatuh tempo.
- Undangan lewat link sekali pakai, berlaku 7 hari, bisa dibatalkan, masuk dengan login Google.
- Tidak ada satu pemegang dana. Setiap setoran mencatat uangnya dari siapa dan sekarang dipegang siapa.
- Setoran yang dipegang sendiri langsung sah. Titipan ke orang lain sah setelah penerimanya mengonfirmasi.
- Setoran bisa dicatat atas nama orang lain.
- Dana bisa dipindahkan ke pemegang lain tanpa menambah total setoran.
- Pemegang dana mana pun bisa membayar vendor dari dana yang dia pegang.
- Layar Rencana menampilkan total dana, kontribusi per orang, dan jumlah yang dipegang tiap orang.

### Landing page dan pemasangan

- Halaman publik di alamat utama yang menjelaskan app, sifatnya yang gratis, dan izin Google yang diminta.
- Tombol **Pasang gratis**: dialog pemasangan di Android, panduan Add to Home Screen di iPhone.
- Pilihan **Buka di browser** untuk yang tidak ingin memasang.
- App gratis untuk semua pengguna, tanpa iklan dan tanpa kartu kredit.

## Di luar cakupan

- **V2:** input satu baris (`makan 25rb gopay`), simulasi "kalau beli ini", bahasa selain Indonesia, dan mata uang selain rupiah.
- **Tidak direncanakan:** paket berbayar dan iklan.
- **Tidak dikerjakan:** investasi, scan struk, koneksi otomatis ke bank, pembayaran di dalam app, dan rilis ke App Store atau Play Store.

## Tahap dan kriteria selesai

Tahap 1 sampai 5 dipakai sendiri oleh pemilik produk selama 1 sampai 2 bulan sebelum tahap 6 dibuka ke umum. Isolasi antar pengguna tetap diuji sejak tahap 1.

### Tahap 1: Akun dan Sheet otomatis

- [x] Login Google dan koneksi Drive berjalan dari Safari dan dari ikon Home Screen.
- [x] Folder dan Sheet terbentuk di Drive pengguna dengan semua tab, dropdown, dan validasi.
- [x] Klik dua kali atau koneksi putus di tengah tidak membuat file dobel.
- [x] File yang diganti nama atau dipindahkan tetap terbaca.
- [x] File di Sampah, file terhapus, dan izin yang dicabut punya layar pemulihan.
- [x] Dua akun test tidak bisa membaca data satu sama lain.

Catatan bukti dan yang belum teruji ada di `docs/PROGRESS.md`.

### Tahap 2: Input harian

- [x] Urutan angka uji di `docs/RULES.md` untuk kejadian tahap ini sama persis di Sheet dan di `src/domain/`.
- [x] Belanja, tarik tunai, uang masuk, dan cocokkan saldo berjalan.
- [x] Riwayat dan semua filternya cocok dengan isi Sheet, termasuk saldo berjalan per akun.
- [x] Transaksi offline yang dikirim dua kali tetap satu baris.
- [x] Baris yang diketik atau di-paste mendapat ID setelah refresh. Baris salah ditandai dan tidak dihitung.
- [x] Edit, sortir, dan hapus di Sheet terbaca benar setelah refresh.

Ditutup pemilik pada 2027-01-01. Kiriman offline ganda dan baris salinan baru terbukti dengan Google tiruan dan test unit. Rinciannya ada di `docs/PROGRESS.md`.

### Tahap 3: Kewajiban dan periode

- [ ] Tagihan, Paylater, nalangin, dan refund sesuai angka uji.
- [ ] Gaji lebih awal, terlambat, dan susulan menghasilkan periode yang benar.
- [ ] "Aman dipakai hari ini" sesuai angka uji.

### Tahap 4: Rencana pribadi dan Dashboard

- [ ] Tiga tipe Rencana berjalan untuk satu pengguna.
- [ ] Dashboard terisi dari data asli, tanpa angka contoh.
- [ ] Kedua laporan PDF cocok dengan Riwayat dan angka uji untuk rentang yang sama.
- [ ] PDF bisa dibuat dan dibagikan dari ikon Home Screen iPhone 13, termasuk laporan dengan lebih dari 200 transaksi.

### Tahap 5: Rencana bersama

- [ ] Undang, terima, setor, titip, konfirmasi, pindah pemegang, bayar vendor, dan keluarkan anggota berjalan.
- [ ] Angka uji Rencana bersama sesuai di Sheet kedua peserta.
- [ ] Orang yang diundang bisa memakai Rencana tanpa menghubungkan Drive.
- [ ] Anggota tidak bisa membuka data pribadi atau Rencana lain, termasuk lewat URL dan API langsung.
- [ ] Link yang sudah dipakai, kedaluwarsa, atau dibatalkan ditolak.
- [ ] Anggota yang masih memegang dana tidak bisa dikeluarkan.
- [ ] Kegagalan menulis ke Sheet dicoba ulang tanpa data dobel.

### Tahap 6: Siap dibuka ke umum

- [ ] Landing page, kebijakan privasi, dan ketentuan layanan bisa dibuka tanpa login di domain sendiri.
- [ ] Tombol Pasang diuji di iPhone Safari, Android Chrome, dan browser bawaan WhatsApp atau Instagram.
- [ ] App yang dipasang dari landing page terbuka langsung ke app, bukan ke landing page.
- [ ] Tidak ada klaim, angka pengguna, atau testimoni yang tidak nyata.
- [ ] Google OAuth berstatus "In production" dan verifikasinya selesai.
- [ ] Putus koneksi dan hapus akun berjalan sampai token dicabut.
- [ ] Pembatasan permintaan, penanganan 429, dan pemantauan kuota berjalan.
- [ ] Pemeriksaan keamanan penuh selesai tanpa temuan berat.
- [ ] Beta tertutup dengan beberapa pengguna selesai sebelum pendaftaran dibuka.

## Keputusan pemilik produk

| No. | Keputusan |
| --- | --- |
| 1 | Data pribadi di Google Sheet milik tiap pengguna, Rencana bersama di Supabase |
| 2 | App dipakai banyak pengguna, bukan hanya pemilik produk |
| 3 | Folder dan Sheet dibuat otomatis lewat Google Sheets API, bukan Apps Script |
| 4 | Sisa budget kategori tidak dibawa ke periode berikutnya |
| 5 | Belanja Paylater memotong budget penuh di periode saat beli |
| 6 | Setiap orang memegang dana Rencananya sendiri atau menitipkannya ke orang lain |
| 7 | Titipan dipakai lebih dulu saat membayar vendor, berlaku untuk pemegang mana pun |
| 8 | App gratis, tanpa iklan. Hosting tetap di Vercel dengan subdomain dari `edanararrasyid.my.id` |
| 9 | Nama app "Sisain", tagline "Jajan boleh, sisain juga.", ikon Si Sisa |
| 10 | Perangkat acuan iPhone 13 dengan Safari, dipasang lewat Add to Home Screen |
| 11 | Laporan PDF dua template, dibuat di HP, dikerjakan di tahap 4 |
