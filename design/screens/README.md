# Gambar acuan UI

Satu PNG untuk setiap layar, ukuran iPhone 13 (390 x 844, disimpan 2x). Angkanya data contoh yang saling cocok.

## Cara pakai

1. Buka PNG layar yang akan dibuat **sebelum** menulis kode. Untuk melihat satu tahap sekaligus, buka `design/overview/tahap-N.png`.
2. Kalau perlu ukuran pasti, buka file HTML bernama sama di `design/html/`. HTML itu hanya untuk dibaca. Jangan disalin ke app, karena isinya inline style.
3. Bangun memakai token `design/tokens.css` dan komponen di `docs/DESIGN_SYSTEM.md`.
4. Ambil screenshot hasil di 390 x 844, bandingkan berdampingan dengan PNG, lalu perbaiki bedanya. Cek lagi di lebar 360px.

## Aturan

- Yang harus sama: susunan, urutan, ukuran teks, jarak, warna, jenis tombol, dan bunyi teks.
- Yang boleh beda: angka dan nama, karena berasal dari data pengguna.
- Jangan menambah kartu, ikon, label, atau bagian yang tidak ada di gambar. Kalau sebuah layar belum ada gambarnya, tanya pemilik.
- Kalau gambar bertentangan dengan `docs/`, dokumen yang berlaku. Laporkan bedanya.
- Isi yang lebih panjang dari layar harus bisa digulir, dan tombol utamanya tetap terlihat di bawah.
- Menu yang fiturnya belum jadi tidak ditampilkan. Navigasi bertambah: tahap 2 berisi Beranda, Catat, Lainnya. Tagihan muncul di tahap 3, Rencana di tahap 4.
- Hal yang sama berlaku untuk bagian di dalam layar. Di tahap 2, sembunyikan pilihan Paylater, Patungan, utang, budget, dan tombol PDF. Paylater, utang, dan budget muncul di tahap 3, PDF di tahap 4.
- Tahap 2 belum punya "Aman dipakai hari ini". Beranda menampilkan "Uang yang ada" seperti `beranda-tahap-2.png`, dan layar Tercatat menampilkan sisa saldo akun yang dipakai.
- Gambar `sheet-*` adalah acuan susunan dan warna. Di Google Sheet, buat dengan sel, format, dan grafik bawaan.

`warna-dan-tombol.png` berisi semua varian tombol dan warna uang. `gerak.mp4` berisi contoh gerakan.

## Tahap 1: Akun dan Sheet otomatis

| Gambar | Layar | Dibuka dari |
| --- | --- | --- |
| [`masuk.png`](masuk.png) | Login Google. Tombolnya memakai aset resmi Google | Alamat app tanpa sesi |
| [`hubungkan-drive.png`](hubungkan-drive.png) | Penjelasan izin sebelum layar Google | Setelah login |
| [`membuat-sheet.png`](membuat-sheet.png) | Langkah yang sedang berjalan | Setelah izin diberikan |
| [`membuat-sheet-gagal.png`](membuat-sheet-gagal.png) | Gagal di tengah, bisa dilanjutkan | Google tidak menjawab |
| [`sheet-selesai.png`](sheet-selesai.png) | Sheet jadi | Semua langkah selesai |
| [`saldo-awal.png`](saldo-awal.png) | Isi saldo dan perkiraan gajian | sheet-selesai |
| [`pulihkan-sampah.png`](pulihkan-sampah.png) | File ada di Sampah | App dibuka, file di Sampah |
| [`pulihkan-terhapus.png`](pulihkan-terhapus.png) | File hilang permanen | App dibuka, file tidak ada |
| [`google-terputus.png`](google-terputus.png) | Izin dicabut | Google menjawab invalid_grant |
| [`akun-google.png`](akun-google.png) | Zona waktu, putuskan, keluar | Lainnya |
| [`sheet-transaksi.png`](sheet-transaksi.png) | Isi tab Transaksi di Google Sheet | Google Sheet |

## Tahap 2: Input harian

| Gambar | Layar | Dibuka dari |
| --- | --- | --- |
| [`beranda-tahap-2.png`](beranda-tahap-2.png) | Beranda sebelum Aman dipakai ada | Setelah saldo awal |
| [`beranda-kosong.png`](beranda-kosong.png) | Belum ada transaksi. Ganti angkanya seperti beranda-tahap-2 | Pengguna baru |
| [`beranda-offline.png`](beranda-offline.png) | Ada transaksi yang belum terkirim | Tanpa internet |
| [`memuat.png`](memuat.png) | Data lama tetap tampil saat memuat | Buka app |
| [`gagal-memuat.png`](gagal-memuat.png) | Sheet tidak bisa dibaca | Google gagal |
| [`catat-belanja.png`](catat-belanja.png) | Input utama | Koin Catat |
| [`catat-detail.png`](catat-detail.png) | Tanggal, catatan, patungan (patungan di tahap 3) | Tambah detail |
| [`catat-salah.png`](catat-salah.png) | Pesan salah input | Simpan tanpa nominal |
| [`tercatat.png`](tercatat.png) | Berhasil. Di tahap 2 angkanya saldo akun yang dipakai | Simpan belanja |
| [`tarik-tunai.png`](tarik-tunai.png) | Pindah M-Banking ke Cash | Beranda |
| [`uang-masuk.png`](uang-masuk.png) | Pemasukan selain gaji | Beranda |
| [`topup-pindah.png`](topup-pindah.png) | Pindah antar akun sendiri | Akun dan saldo |
| [`riwayat.png`](riwayat.png) | Daftar transaksi | Lihat riwayat |
| [`riwayat-filter.png`](riwayat-filter.png) | Lembar filter | Tombol Filter |
| [`riwayat-akun.png`](riwayat-akun.png) | Satu akun dengan saldo berjalan | Filter akun |
| [`riwayat-kosong.png`](riwayat-kosong.png) | Tidak ada hasil | Filter terlalu sempit |
| [`detail-transaksi.png`](detail-transaksi.png) | Rincian satu transaksi | Baris di Riwayat |
| [`ubah-transaksi.png`](ubah-transaksi.png) | Ubah | Detail |
| [`hapus-transaksi.png`](hapus-transaksi.png) | Konfirmasi hapus | Detail |
| [`ubah-konflik.png`](ubah-konflik.png) | Baris sudah berubah di Sheet | Simpan perubahan |
| [`baris-bermasalah.png`](baris-bermasalah.png) | Baris Sheet yang salah | Peringatan di Beranda |
| [`lainnya.png`](lainnya.png) | Menu Lainnya. Tampilkan hanya yang sudah jadi | Navigasi |
| [`akun-saldo.png`](akun-saldo.png) | Daftar akun | Lainnya |
| [`tambah-akun.png`](tambah-akun.png) | Akun baru | Akun dan saldo |
| [`cocokkan-saldo.png`](cocokkan-saldo.png) | Samakan dengan uang asli | Akun dan saldo |

## Tahap 3: Kewajiban dan periode

| Gambar | Layar | Dibuka dari |
| --- | --- | --- |
| [`beranda.png`](beranda.png) | Beranda lengkap dengan Aman dipakai | Navigasi |
| [`beranda-kurang.png`](beranda-kurang.png) | Dana tidak cukup sampai gajian | Dana bebas negatif |
| [`gajian-lewat.png`](gajian-lewat.png) | Perkiraan gajian sudah lewat | Beranda |
| [`tercatat-lewat.png`](tercatat-lewat.png) | Belanja melewati jatah | Simpan belanja |
| [`gaji-masuk.png`](gaji-masuk.png) | Gaji dan periode baru | Uang masuk |
| [`perkiraan-gajian.png`](perkiraan-gajian.png) | Ubah tanggal | Lainnya |
| [`catat-paylater.png`](catat-paylater.png) | Belanja cicilan | Catat, pilih Paylater |
| [`catat-patungan.png`](catat-patungan.png) | Nalangin | Tambah detail |
| [`tagihan.png`](tagihan.png) | Daftar tagihan | Navigasi |
| [`bayar-tagihan.png`](bayar-tagihan.png) | Bayar tagihan atau cicilan | Tombol Bayar |
| [`tagihan-lewat.png`](tagihan-lewat.png) | Ada yang lewat jatuh tempo | Navigasi |
| [`tagihan-kosong.png`](tagihan-kosong.png) | Belum ada tagihan | Navigasi |
| [`tambah-tagihan.png`](tambah-tagihan.png) | Tagihan baru | Tagihan |
| [`utang-piutang.png`](utang-piutang.png) | Utang dan piutang per orang | Akun dan saldo |
| [`piutang-dibayar.png`](piutang-dibayar.png) | Terima pembayaran | Utang dan piutang |
| [`kategori-budget.png`](kategori-budget.png) | Budget per kategori | Lainnya |
| [`ubah-budget.png`](ubah-budget.png) | Ubah satu kategori | Kategori dan budget |

## Tahap 4: Rencana pribadi, Dashboard, dan Laporan

| Gambar | Layar | Dibuka dari |
| --- | --- | --- |
| [`rencana-daftar.png`](rencana-daftar.png) | Semua rencana | Navigasi |
| [`rencana-kosong.png`](rencana-kosong.png) | Belum ada rencana | Navigasi |
| [`buat-rencana.png`](buat-rencana.png) | Rencana baru | Rencana |
| [`rencana-tabungan.png`](rencana-tabungan.png) | Detail tabungan | Rencana |
| [`rencana-iuran.png`](rencana-iuran.png) | Detail iuran | Rencana |
| [`tambah-kebutuhan.png`](tambah-kebutuhan.png) | Item event: DP dan pelunasan | Detail event |
| [`laporan-ringkasan.png`](laporan-ringkasan.png) | Pilih isi Ringkasan | Lainnya |
| [`laporan-mutasi.png`](laporan-mutasi.png) | Pilih isi Mutasi | Lainnya atau Riwayat |
| [`laporan-siap.png`](laporan-siap.png) | PDF jadi | Buat PDF |
| [`pdf-ringkasan.png`](pdf-ringkasan.png) | File PDF Ringkasan | Bagikan |
| [`pdf-mutasi.png`](pdf-mutasi.png) | File PDF Mutasi | Bagikan |
| [`sheet-dashboard.png`](sheet-dashboard.png) | Tab Dashboard di Google Sheet | Google Sheet |

## Tahap 5: Rencana bersama

| Gambar | Layar | Dibuka dari |
| --- | --- | --- |
| [`rencana-bersama.png`](rencana-bersama.png) | Detail event bersama | Rencana |
| [`konfirmasi-titipan.png`](konfirmasi-titipan.png) | Titipan menunggu penerima | Detail event |
| [`setor-dana.png`](setor-dana.png) | Setor atau titip | Detail event |
| [`bayar-vendor.png`](bayar-vendor.png) | Bayar dari dana yang dipegang | Detail event |
| [`pindah-pemegang.png`](pindah-pemegang.png) | Pindah pemegang dana | Anggota |
| [`undang.png`](undang.png) | Buat link undangan | Undang |
| [`terima-undangan.png`](terima-undangan.png) | Orang yang diundang | Link |
| [`undangan-ditolak.png`](undangan-ditolak.png) | Link tidak berlaku | Link |
| [`anggota.png`](anggota.png) | Anggota dan undangan | Detail event |

## Tahap 6: Siap dibuka ke umum

| Gambar | Layar | Dibuka dari |
| --- | --- | --- |
| [`landing-hp.png`](landing-hp.png) | Halaman utama di HP | Alamat utama |
| [`landing-desktop.png`](landing-desktop.png) | Halaman utama di layar lebar | Alamat utama |
| [`pasang-iphone.png`](pasang-iphone.png) | Panduan pasang | Pasang gratis di iPhone |
| [`bantuan.png`](bantuan.png) | Bantuan | Lainnya |
| [`privasi.png`](privasi.png) | Privasi | Lainnya |
| [`hapus-akun.png`](hapus-akun.png) | Konfirmasi hapus akun | Akun Google |
