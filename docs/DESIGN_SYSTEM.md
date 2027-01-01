# Design System Sisain

Brand dan app memakai satu bahasa visual: biru, hijau lime, Si Sisa, dan bentuk saku. Dasar warnanya dari **Industrial Blue** milik pemilik, lalu disesuaikan dengan brand Sisain. Kalau dua sumber itu berbeda, dokumen ini yang berlaku. Nilai token ada di `design/tokens.css`.

**Design Read:** app keuangan pribadi untuk orang yang mencatat sambil berdiri di kasir, gaya berani, ramah, dan jelas.
**Dial:** ENERGY 2 / RHYTHM 2 / MOTION 2

## Prinsip

- **Angka adalah tokohnya.** Satu angka utama per layar. Bagian lain mengalah.
- **Kejelasan di atas dekorasi.** Setiap layar menyelesaikan satu pekerjaan.
- **Datar.** Struktur dibentuk bidang warna, saku, dan garis `line`, bukan bayangan.
- **Bisa ditebak.** Tombol yang sama selalu di tempat yang sama.
- **Tidak terlihat seperti template.** Kalau bisa dikira dashboard SaaS generik, ulangi.

## Brand

- **Nama:** Sisain. Di kalimat ditulis "Sisain", di wordmark huruf kecil semua: `sisain`.
- **Tagline:** "Jajan boleh, sisain juga."
- **Wordmark:** Plus Jakarta Sans 800, jarak huruf -0,055em. Warna `ink` di latar terang, putih di latar `primary`.
- **Ikon dan maskot:** Si Sisa, koin hijau yang mengintip dari saku. Pakai file di `public/icons/`. Jangan menggambar ulang, memutar, mengganti warna, atau menambah mulut dan tangan. Satu pengecualian: ikon saat memuat dimulai dari versi pucat, lalu terisi warna aslinya.

| Tempat | Si Sisa |
| --- | --- |
| Ikon app, landing page, layar masuk | Ya |
| Layar kosong dan selesai membuat Sheet | Ya, satu per layar |
| Beranda | Ya, kecil, selama "Aman dipakai" lebih dari 0 |
| Tagihan, selama dananya cukup | Ya, dengan bubble |
| Rencana | Ya, sebagai penanda di garis progres |
| Laporan PDF | Ya, kecil, di kepala halaman pertama dan pratinjaunya |
| Setelah belanja tersimpan | Ya, besar, selama "Aman dipakai" masih ada |
| Form dan daftar | Tidak, supaya input tetap jadi fokus |
| Pesan gagal, saldo kurang, tagihan lewat jatuh tempo, hapus data | Tidak, karena terasa meremehkan masalah |

## Ucapan Si Sisa

Bubble di sebelah Si Sisa berganti tiap 5 detik, paling banyak 5 ucapan, lalu berhenti di ucapan terakhir. Sentuh Si Sisa untuk lanjut.

- **Isinya selalu dari data pengguna.** Kalau tidak ada data yang cocok, ucapan itu dilewati. Jangan mengarang angka.
- Maksimal 50 karakter, dua baris. Santai, tanpa kata ganti orang, tanpa emoji.
- Tidak menghakimi, tidak menyuruh berutang, dan tidak memberi saran investasi.
- Ucapan pertama selalu tentang keadaan hari ini. Sisanya dipilih bergantian supaya tidak sama setiap buka app.
- Bubble tidak dibacakan otomatis oleh pembaca layar. Informasi pentingnya tetap ada di layar sebagai teks biasa.

| Syarat | Ucapan |
| --- | --- |
| Aman dipakai masih di atas 50% jatah | "Masih aman. Jajan dikit boleh." |
| Aman dipakai minimal Rp25.000, dan minimal 25% jatah | "Kopi 25 ribu? Masih masuk." |
| Aman dipakai di bawah 25% jatah | "Tinggal dikit. Pelan-pelan, ya." |
| Belum ada belanja hari ini | "Belum jajan hari ini. Rekor?" |
| Ada belanja hari ini | "Makan hari ini 40 ribu. Kenyang?" |
| Tagihan terdekat, dananya cukup | "Cicilan sepatu 9 hari lagi. Udah disisain, tenang." |
| Gajian minimal 3 hari lagi | "14 hari lagi gajian. Kuat, yuk." |
| Gajian besok | "Besok gajian. Akhirnya." |
| Gaji baru masuk | "Gajian! Sisain dulu, baru jajan." |

Ucapan yang lebih dari 50 karakter karena nama tagihannya panjang dilewati. Di hari gaji pemula dicatat, ucapan gajian tampil pertama.

Saat "Aman dipakai" 0 atau kurang, atau perkiraan gajian sudah lewat, Si Sisa dan bubble tidak tampil. Beranda memakai kalimat biasa yang menjelaskan keadaan dan tindakan berikutnya.

## Motif saku

Ini ciri utama Sisain dan dipakai di semua layar utama.

- **Bagian atas** berlatar `primary` dan berisi satu hal terpenting: angka utama atau input nominal.
- **Bagian bawah** adalah saku: `surface` dengan sudut atas `radius-pocket` dan satu garis jahitan putus-putus `primary` di tepi atasnya. Semua daftar dan tombol ada di dalam saku.
- Garis jahitan hanya satu per layar dan hanya di tepi atas saku. Jangan dipakai sebagai pemisah biasa.
- Di Beranda, Si Sisa mengintip dari balik saku selama "Aman dipakai" lebih dari 0. Saat 0 atau kurang, dia tidak tampil.
- Layar pengaturan dan layar yang isinya daftar panjang memakai bagian atas pendek, cukup untuk judul.

## Warna

| Pakai untuk | Token |
| --- | --- |
| Bagian atas layar utama, tombol lanjut, link, fokus | `primary` |
| Uang yang tersisa atau terkumpul, pilihan aktif, progres, Si Sisa | `lime` |
| Teks di atas `primary` | `on-primary` |
| Teks di atas `lime` | `ink` |
| Saku, kartu, form | `surface` |
| Latar layar pengaturan | `canvas` |
| Garis pemisah | `line` |
| Batas input dan pilihan | `line-control` |
| Teks utama, saldo, dan nominal tanpa arah | `ink` |
| Uang keluar | `money-out`, latar `danger-soft` |
| Uang masuk | `money-in`, latar `success-soft` |
| Uang pindah | `money-move`, latar `primary-soft` |
| Label dan keterangan | `ink-muted` |
| Menu navigasi aktif | `primary-soft` dengan teks `primary-hover` |
| Tombol simpan dan setuju, lunas, terkonfirmasi | `success` |
| Menunggu, belum terkirim, jatuh tempo dekat | `warning` |
| Batal, tolak, hapus, kurang, lewat jatuh tempo | `danger` |

- **Lime hanya untuk tiga hal:** uang yang masih ada, pilihan yang sedang aktif, dan koin Catat. Jangan dipakai sebagai hiasan atau status.
- Lime sebagai teks hanya di atas `primary` dan minimal 24px tebal, karena kontrasnya 3,9:1. Di latar terang lime tidak pernah menjadi teks.
- Pilihan aktif memakai isi `lime` dan garis 2px `ink`, supaya tidak dibedakan oleh warna saja.
- Kalau "Aman dipakai" kurang, bagian atas tetap `primary`, angkanya `danger` di dalam kotak putih dengan kata "Kurang", dan penjelasan serta tindakannya ada di saku.

### Warna uang

- Keluar merah dengan tanda `-`. Masuk hijau dengan tanda `+`. Pindah biru tanpa tanda, karena total uang tidak berubah.
- Refund memakai hijau. Sisih dan Lepas memakai biru.
- **Saldo, target, budget, dan tagihan yang belum dibayar tetap `ink`.** Uangnya belum bergerak. Kalau semua angka berwarna, warnanya tidak lagi memberi tahu apa pun.
- Tanda atau kata selalu ada bersama warnanya, supaya tetap terbaca oleh orang yang buta warna.
- Merah dan hijau tidak pernah ditulis langsung di atas `primary`, karena kontrasnya hanya 1,1:1. Taruh di kotak `danger-soft`, `success-soft`, atau putih.

### Warna tombol

| Arti | Tampilan | Contoh |
| --- | --- | --- |
| Simpan dan setuju | `success` terisi, teks putih | Simpan belanja, Bayar, Setor dana, Konfirmasi |
| Pintasan uang masuk | `success-soft`, teks `success` | Uang masuk |
| Hapus permanen | `danger` terisi, teks putih | Hapus transaksi, Hapus akun |
| Tolak | `danger-soft`, teks `danger` | Tolak titipan |
| Batal | Putih, teks dan garis 2px `danger`. Di atas `primary` tanpa garis | Batal di form |
| Lanjut dan buka | `primary` terisi, teks putih | Ke Beranda, Tampilkan 6 transaksi |
| Pindah dan pendukung | `primary-soft`, teks `primary-hover` | Tarik tunai, Bayar vendor |
| Netral | Putih, garis `line-control`, teks `ink` | Catat lagi, Batal di dialog hapus |

- **Di dialog hapus, Batal memakai varian netral.** Kalau dua tombol sama-sama merah, orang bisa salah sentuh dan datanya hilang.
- Tombol yang menyetujui selalu di kanan, yang membatalkan di kiri.
- Paling banyak satu tombol terisi per kelompok aksi. Daftar tagihan boleh punya satu tombol Bayar per baris.
- Teks tombol selalu menyebut tindakannya. Warna hanya memperkuat.

## Tipografi

Satu font untuk brand dan app: Plus Jakarta Sans. Muat lewat fitur font Next.js, bukan dari CDN saat runtime.

| Gaya | Ukuran | Pakai |
| --- | --- | --- |
| `amount-hero` | 52/60, 800, jarak -0,04em | Angka utama di bagian atas. Turun ke 44 untuk nominal panjang |
| `amount-input` | 56/68, 800, jarak -0,04em | Nominal saat mencatat |
| `page-title` | 22/30, 800, jarak -0,03em | Satu per layar |
| `section-title` | 18/24, 800, jarak -0,02em | Judul bagian |
| `amount` | 16/24, 700 | Nominal di daftar |
| `body-strong` | 15/20, 600 | Nama transaksi, isi pilihan |
| `body` | 14/20, 500 | Teks biasa |
| `caption` | 13/18, 500 | Tanggal, metode, bantuan |

- Angka di daftar dan tabel memakai `tabular-nums` supaya sejajar.
- Angka besar memakai `proportional-nums`, karena bentuk angka 1 versi tabular terlihat kaku di ukuran besar.
- Tidak ada label kapital semua dan tidak ada font mono.

## Penyesuaian mobile

| Hal | Industrial Blue | App ini | Alasan |
| --- | --- | --- | --- |
| Tinggi tombol dan input | 36px | 52px, pilihan 48px | Sasaran sentuh minimal 44px |
| Teks di dalam input | 14px | 16px | Mencegah iOS memperbesar layar saat input dipilih |
| Tinggi baris daftar | 40px | Minimal 56px | Dua baris teks dan mudah disentuh |
| Navigasi | Sidebar | Bar bawah dengan ikon dan koin Catat di tengah | Terjangkau jempol |
| Radius | 4 sampai 6px | 14px, saku 20px | Mengikuti bentuk ikon Si Sisa |
| Margin samping | 24px | 20px | Ruang untuk nominal panjang |

- Rancang mulai dari 360px. Di layar lebar, konten tetap satu kolom dengan lebar maksimal 480px.
- Hormati safe area iPhone di atas dan bawah.
- Tombol simpan tidak boleh tertutup keyboard.
- Nominal panjang seperti `Rp125.000.000` tidak boleh terpotong. Turunkan ukuran, jangan pakai elipsis.

## Navigasi bawah

Lima posisi: Beranda, Tagihan, **Catat**, Rencana, Lainnya.

- Setiap posisi punya ikon 26px dan label 12px. Label tidak pernah dihilangkan.
- Ikon ada di `design/icons/`. Tidak aktif: garis `ink-muted`. Aktif: ikon terisi, warna `primary-hover`, label 800, dan `aria-current="page"`.
- **Catat** adalah koin `lime` 68px dengan garis 3px `ink` dan tanda plus, menonjol 38px di atas bar. Satu ketukan langsung membuka Catat belanja, tanpa menu perantara.
- Bentuk koin ini hanya untuk Catat. Jangan membuat tombol bulat mengambang lain.
- Bar tampil di empat layar utama. Bar disembunyikan saat mencatat, mengisi form, dan saat keyboard terbuka.
- Beri jarak bawah pada isi yang bisa digulir supaya baris terakhir tidak tertutup koin.
- Tinggi bar mengikuti safe area iPhone.
- Orang yang hanya diundang ke Rencana tidak melihat bar ini.

## Contoh visual

Setiap layar punya gambar acuan di `design/screens/`. Daftar isi, cara pakai, dan tahapnya ada di `design/screens/README.md`. Isinya data contoh.

- Utang dan piutang dibuka dari Akun dan saldo.
- Layar detail memakai panah kembali di kiri judul. Form memakai tombol Batal di kanan.

## Layar

### Landing page

Pekerjaannya: membuat orang paham dalam satu layar, lalu memasang atau mencoba.

1. Judul: **"Jajan boleh, sisain juga."**
2. Kalimat pendukung: "Catat uang dari HP. Datanya tetap di Google Sheet milik sendiri. Gratis, tanpa iklan, tanpa kartu kredit."
3. Tombol **Pasang gratis** (utama) dan **Buka di browser** (sekunder).
4. Tangkapan layar app yang asli dengan data uji berlabel "Contoh". Jangan memakai mockup palsu.
5. Tiga hal yang membedakan, ditulis sebagai teks dan bukan deretan kartu ikon: tarik tunai bukan pengeluaran, "Aman dipakai hari ini", dan Rencana bersama.
6. Izin Google: app hanya bisa membuka file yang dibuatnya sendiri.
7. Footer: privasi, ketentuan, dan kontak.

Aturannya:

- Tidak ada testimoni, jumlah pengguna, logo media, atau FAQ karangan.
- Jangan menulis "gratis selamanya", "terbaik", atau "aman 100%".
- Pakai kata "Pasang", bukan "Download", karena tidak ada file yang diunduh.
- Di layar lebar, isi landing page boleh sampai 960px. Batas 480px hanya untuk app.
- Panduan iPhone berisi langkah bergambar dari layar Safari yang asli, bisa ditutup, dan bisa dibaca pembaca layar.

### Mulai

Pekerjaannya: dari login sampai belanja pertama.

1. **Masuk dengan Google.** Satu kalimat tentang fungsi app dan satu tombol. Tombol mengikuti pedoman merek Google.
2. **Hubungkan Google Drive.** Jelaskan sebelum layar izin: app membuat satu folder dan satu spreadsheet, dan tidak bisa melihat file lain.
3. **Membuat Sheet.** Tampilkan langkah yang benar-benar sedang berjalan. Kalau gagal, tombolnya melanjutkan dari langkah terakhir.
4. **Isi saldo awal.** M-Banking dan Cash dulu. Akun lain, budget, dan perkiraan gajian bisa dilewati.

Orang yang datang dari undangan langsung masuk ke Rencana. Langkah 2 sampai 4 hanya ditawarkan, tidak diwajibkan.

### Lainnya

Pekerjaannya: menemukan pengaturan atau laporan dengan cepat.

1. **Laporan PDF** sebagai blok `primary-soft` di paling atas, dengan gambar kecil laporannya. Hanya menu ini yang tampil besar.
2. **Data:** Riwayat, Buka Google Sheet
3. **Atur uang:** Akun dan saldo, Kategori dan budget, Perkiraan gajian
4. **App:** Pasang di HP, Bantuan, Privasi, Akun Google

- Setiap baris punya ikon garis, nama, dan nilai saat ini kalau ada, misalnya "3 akun".
- Pasang di HP disembunyikan kalau app sudah dipasang.
- Akun Google berisi zona waktu, putuskan Google Drive, keluar, dan hapus akun. Hapus akun paling bawah, `danger`, dan selalu lewat dialog.

### Laporan PDF

Pekerjaannya: membuat laporan yang benar tanpa coba-coba.

1. Bagian atas: kertas laporan yang keluar dari saku. Judul, rentang, total, dan jumlah transaksinya ikut berubah saat pilihan diganti
2. Pilihan isi: Ringkasan atau Mutasi
3. Rentang, lalu jenis dan akun khusus Mutasi
4. Tombol **Buat PDF**. Kalau kosong, tombolnya mati dan bertuliskan "Tidak ada transaksi di rentang ini"

Setelah jadi, tampilkan "Laporan siap", nama file, lalu **Bagikan PDF**, **Lihat PDF**, dan **Ubah isi**.

### Isi file PDF

Contoh jadi dan template acuannya ada di `design/laporan/`.

- A4 tegak, margin 40pt, latar putih. Bidang biru hanya di kepala halaman pertama supaya hemat tinta.
- Kepala berisi wordmark, judul, rentang, dan Si Sisa yang mengintip dari saku. Halaman berikutnya hanya kepala tabel.
- Warna uang sama dengan app. Tanda `+` dan `-` tetap ada supaya terbaca saat dicetak hitam putih.
- Kotak saldo akhir dan sisa memakai `primary` dengan angka `lime`.
- Kepala tabel berulang di setiap halaman. Satu transaksi tidak boleh terpotong ke dua halaman.
- Kaki setiap halaman: "Catatan pribadi, bukan dokumen resmi bank." dan "Halaman 1 dari 5".
- Tidak meniru tampilan rekening koran bank mana pun.

### Beranda

Pekerjaannya: tahu berapa yang aman dipakai, lalu mencatat.

1. "Aman dipakai hari ini" dengan `amount-hero` dan sisa hari ke gajian
2. Saldo M-Banking dan Cash sebagai baris, bukan deretan kartu KPI
3. Tagihan terdekat, hanya kalau ada
4. Tombol sekunder **Tarik tunai** dan **Uang masuk**. Belanja dicatat lewat koin Catat
5. Lima transaksi terakhir

### Riwayat

Pekerjaannya: menemukan satu transaksi, atau melihat total satu rentang. Dibuka dari "Lihat riwayat" di Beranda. Menyentuh baris saldo di Beranda membuka Riwayat dengan akun itu sudah terpilih.

1. Bagian atas: rentang dengan panah kiri dan kanan, lalu total Keluar dan Masuk
2. Pilihan cepat: Semua, Keluar, Masuk, Pindah
3. Daftar per tanggal. Hari ini dan kemarin ditulis dengan kata
4. Tombol **PDF** membuka Laporan PDF berisi Mutasi dengan filter yang sedang aktif
5. Tombol Filter membuka lembar bawah berisi pencarian, rentang, akun, dan kategori. Tombolnya menyebut jumlah hasil: "Tampilkan 6 transaksi"

- Warna nominal mengikuti bagian Warna uang. Total Keluar dan Masuk tampil di dua kotak berwarna.
- Pilihan cepat yang aktif memakai warna jenisnya: Keluar merah, Masuk hijau, Pindah biru. Semua tetap `lime`.
- Filter yang aktif selalu terlihat di tombol Filter, misalnya "M-Banking" atau "M-Banking +1". Rentang tidak ikut, karena sudah terlihat di judulnya.
- Di lembar Filter, akun memakai pilihan dan kategori memakai dropdown. "Pilih tanggal" memunculkan kolom Dari dan Sampai. Escape atau menyentuh area gelap membatalkan perubahan.
- Panah bulan berhenti di bulan ini dan di bulan saldo awal paling lama. Panah hilang saat tanggal dipilih sendiri.
- Tampil 50 kejadian sekali muat, lalu "Tampilkan lebih banyak".
- Kalau hasilnya kosong: "Tidak ada transaksi yang cocok." dengan tombol "Hapus filter", yang juga mengembalikan jenis ke Semua. Bulan kosong tanpa filter: "Belum ada transaksi di bulan ini." Kotak total disembunyikan kalau tidak ada yang bisa dihitung.
- Tanpa Si Sisa, karena layar ini untuk membaca data.

### Detail dan ubah transaksi

Pekerjaannya: memeriksa satu kejadian, lalu membetulkan atau menghapusnya. Dibuka dari baris di Riwayat dan "Hari ini" di Beranda.

- Kembali ke layar asalnya, dengan filter, jumlah baris, dan posisi gulir yang sama.
- Pindah menampilkan saldo setelahnya untuk kedua akun.
- Yang tidak bisa diwakili form memakai "Buka Google Sheet" sebagai pengganti Ubah transaksi.
- Yang belum terkirim hanya bisa dilihat.
- Lembar konflik menampilkan nominal kedua versi, ditambah kolom lain yang berbeda. Menutupnya tidak memilih apa pun.

### Catat belanja

1. Nominal, langsung aktif dengan keyboard angka
2. Kategori yang paling sering dipakai, sisanya di balik "Lainnya"
3. Cara bayar, sudah terpilih sesuai yang terakhir
4. Tombol **Simpan belanja**

Tombol cepat 10, 20, 50, dan 100 rb mengisi nominal sekali sentuh.

Setelah tersimpan, tampilkan "Tercatat!", rincian belanja, dan sisa "Aman dipakai". Pilihannya **Catat lagi** dan **Ke Beranda**. Kalau jatah terlewati, tampilkan "Lewat dari jatah hari ini" dengan angka `danger` di kotak putih, tanpa Si Sisa. Saat offline, tulis "Tersimpan di HP. Dikirim saat online."

Tanggal, patungan, dan catatan ada di balik "Tambah detail". Memilih Paylater membuka tenor, cicilan, dan jatuh tempo.

### Rencana

Total dana dibanding target, kebutuhan terdekat, kontribusi dan jumlah yang dipegang tiap orang, lalu daftar setoran atau item. Titipan yang menunggu konfirmasi tampil paling atas untuk penerimanya. Kalau pengguna menitip dan punya dana yang sudah disisihkan, form menawarkan mengambil dari dana itu. Orang tanpa tracker melihat layar yang sama tanpa navigasi ke fitur pribadi.

## Komponen

| Komponen | Aturan |
| --- | --- |
| Button | Tinggi 52px, radius `radius-control`. Varian mengikuti tabel Warna tombol |
| PocketSheet | Bagian saku beserta garis jahitannya. Satu komponen untuk semua layar |
| AmountInput | Titik ribuan muncul saat mengetik, disimpan sebagai integer |
| ChoiceChip | Kategori dan cara bayar. Terpilih = isi `lime`, garis 2px `ink`, dan `aria-pressed`. Pengecualian: pilihan jenis di Riwayat |
| MoneyText | Satu-satunya tempat yang menentukan warna dan tanda nominal, dari jenis transaksinya |
| TransactionRow | Nama dan metode di kiri, nominal rata kanan lewat MoneyText |
| StatusPill | Hanya untuk status asli: Lunas, Menunggu, Belum terkirim, Lewat jatuh tempo |
| ProgressBar | Isi `lime` dengan ujung `ink` di atas putih. Selalu disertai angka terkumpul dan target |
| BottomSheet | Satu-satunya elemen dengan `shadow-float`. Bisa ditutup dengan Escape dan tombol |

## Keadaan

Setiap layar yang memuat data wajib punya semuanya.

| Keadaan | Contoh teks |
| --- | --- |
| Kosong | "Belum ada transaksi di periode ini. Catat belanja pertama." |
| Memuat | Data tersimpan tetap tampil dengan "Diperbarui 14.32" dan ikon kecil. Tanpa data tersimpan: ikon besar dan "Membaca Google Sheet". Lebih dari 6 detik: "Koneksi lambat, masih memuat" |
| Gagal | "Google Sheet tidak bisa dibaca. Data terakhir pukul 14.32. Coba lagi" |
| Offline | "Tersimpan di HP. Dikirim saat online." Di Beranda: "Sedang offline. 1 transaksi dikirim saat online." |
| Google gagal saat menyimpan | "Tersimpan di HP. Dikirim lagi otomatis." |
| Halaman yang butuh server | "Butuh internet untuk membuka halaman ini." |
| Catatan ditolak | "2 transaksi tidak bisa dikirim dan belum dihitung." Alasannya ada di Perlu dicek |
| Baris bermasalah | "3 baris di Sheet perlu dicek dan belum dihitung." |
| Google terputus | "Koneksi Google terputus. Data di Sheet tetap aman. Hubungkan ulang" |
| Sheet di Sampah | "Sheet ada di Sampah Google Drive. Pulihkan untuk melanjutkan." |
| Konflik saat mengubah | "Transaksi ini sudah diubah di Sheet. Pilih versi yang mau dipakai." |
| Konflik saat menghapus | "Transaksi ini sudah diubah di Sheet. Ini versi terbarunya." Tidak ada yang dihapus |
| Sheet berubah tepat saat menulis | "Sheet berubah tepat saat disimpan, jadi baris lain mungkin ikut berubah." Hanya tombol Buka Google Sheet |
| Gaji terlambat | "Perkiraan gajian sudah lewat. Apakah gaji sudah masuk?" |

## Teks

- Bahasa Indonesia formal-netral. Tidak memakai lo, gw, atau kamu. Nada santai hanya ada di nama, tagline, landing page, ucapan Si Sisa, dan layar "Tercatat!".
- Tombol menyebut tindakannya: "Simpan belanja", "Konfirmasi setoran". Bukan "Submit" atau "OK".
- Format: `Rp1.250.000`, `98,4%`, `27 Des 2026`, `14.32`.
- Konfirmasi hapus menyebut akibatnya, bukan hanya "Yakin?".
- Tanpa emoji dan em dash. Tanda seru hanya di "Tercatat!" dan ucapan Si Sisa.

## Gerak

Gerak punya dua tugas: membuat Si Sisa terasa hidup, dan memberi tahu bahwa sesuatu berhasil.

| Gerak | Tempat | Aturan |
| --- | --- | --- |
| Si Sisa bernapas dan berkedip | Beranda, Tagihan | Naik turun 5px tiap 1,7 detik, kedip tiap 4,6 detik |
| Si Sisa melompat | Saat disentuh | 0,5 detik, lalu ucapannya berganti |
| Bubble muncul | Saat ucapan berganti | 0,38 detik dengan sedikit pantulan |
| Koin masuk saku | Setelah belanja tersimpan | Sekali, sekitar 1 detik. Tombol langsung bisa ditekan |
| Si Sisa meluncur di garis progres | Rencana | Sekali saat layar dibuka, 0,9 detik |
| Ikon Sisain terisi dari kosong sampai penuh warna | Pindah halaman dan mengambil data | Lebarnya 15% layar, dari 48 sampai 60px. Terisi 0,6 detik, bertahan penuh, lalu mengulang tiap 1,65 detik. Selalu disertai teks, dan tidak pernah hilang sebelum penuh |
| Isi halaman masuk | Setelah ikon memuat penuh | Ikon memudar 0,16 detik, lalu isi saku naik 32px dari bawah selama 0,32 detik |
| Saku turun | Beranda, saat Si Sisa muncul | Sekali, 0,4 detik |
| Umpan balik lain | Tombol, pilihan | 120 sampai 150ms |

- Hanya Si Sisa dan ikon Sisain saat memuat yang boleh bergerak berulang. Bagian lain diam.
- Animasi berhenti saat app di latar belakang atau Si Sisa tidak terlihat, supaya hemat baterai.
- Hanya `transform` dan `opacity`. Tidak memakai library animasi.
- Angka uang tidak pernah dianimasikan menghitung naik.
- `prefers-reduced-motion` mematikan semuanya, dan ucapan hanya berganti saat disentuh.

## Aksesibilitas

- Kontras teks minimal 4,5:1. Batas input minimal 3:1.
- Fokus terlihat: garis 2px `primary` dengan jarak 2px.
- Semua input punya label yang terlihat. Pesan salah menjelaskan cara memperbaikinya.
- Zoom halaman tidak boleh dimatikan.

## Dilarang

Gradien, glassmorphism, blur, glow, dark mode, bayangan pada kartu, garis warna di sisi kiri kartu, ilustrasi stok, deretan kartu KPI seragam, dan data contoh yang terlihat asli.

## Pengecualian antislop

Keputusan ini datang dari design system dan brand pemilik. Catat di Delivery Gate, jangan tanya ulang.

| Aturan | Keputusan | Alasan |
| --- | --- | --- |
| R-21, tema | Satu tema, tanpa toggle | Brand hanya punya satu tema |
| R-04, ikon | Ikon navigasi buatan sendiri. Lucide stroke 2px untuk ikon lain yang belum ada | Beranda memakai bentuk saku dari brand |
| R-19, gerak berulang | Hanya Si Sisa dan ikon Sisain saat memuat | Maskot adalah ciri brand, dan permintaan pemilik |
| R-29, jumlah warna | Merah, hijau, dan biru dipakai bersama `lime` | Tiap warna punya satu arti tetap, dan permintaan pemilik |
| R-06, font | Plus Jakarta Sans | Sudah menjadi huruf wordmark, jadi brand dan app menyatu |

Logo dan ikon sudah disetujui, lihat bagian Brand. Aset brand baru tetap butuh persetujuan pemilik.
