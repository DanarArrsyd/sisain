# Arsitektur

Setiap pengguna punya Google Sheet di Google Drive miliknya sendiri. Supabase hanya menyimpan akun, izin Google, dan Rencana bersama. Setiap data punya satu tempat utama, jadi tidak ada sinkronisasi dua arah.

```
HP pengguna (PWA)
      |
      v
Server Next.js (Vercel) ---- Google Drive API + Sheets API ----> Sheet milik pengguna
      |                                                          (data pribadi)
      v
Supabase (login, izin Google terenkripsi, Rencana bersama)
      |
      +---- salinan lewat server ----> tab "Rencana Bersama" di Sheet tiap peserta
```

## Keputusan

| Keputusan | Alasan | Yang dikorbankan |
| --- | --- | --- |
| Google Sheets API, bukan Apps Script | Apps Script harus dipasang dan diizinkan di Sheet setiap pengguna | ID baris manual baru terisi saat app membaca Sheet |
| Izin `drive.file` saja | App hanya menyentuh file yang dibuatnya, dan verifikasi Google lebih ringan | App tidak bisa membuka Sheet lama tanpa dipilih pengguna |
| Data pribadi tetap di Sheet pengguna | Bebas diedit, dan tetap milik pengguna kalau berhenti memakai app | Dibatasi kuota Sheets API |
| Izin Drive terpisah dari login | Orang yang hanya diundang ke Rencana tidak perlu memberi izin Drive | Satu layar izin tambahan untuk yang memakai tracker |
| PWA, bukan Expo | V1 tidak butuh fitur native | Tidak ada akses native penuh |
| Perhitungan di `src/domain/` | Satu implementasi yang bisa diuji | Rumus Dashboard harus dicocokkan dengan angka uji |

## Struktur repo

```
src/
  app/            halaman dan route handler
  components/     komponen UI
  domain/         perhitungan uang, fungsi murni tanpa I/O
  server/
    auth/         sesi dan pemeriksaan akses
    google/       OAuth, Drive, Sheets
    sheet/        template, versi skema, baca, tulis
    plans/        Rencana bersama dan outbox
  offline/        IndexedDB dan antrean kirim
supabase/         migrasi dan test RLS
design/           tokens.css
public/icons/     ikon app
docs/
```

`src/domain/` tidak boleh mengimpor dari folder lain. `src/server/` tidak boleh diimpor komponen client.

## Isolasi antar pengguna

Ini aturan terpenting di dokumen ini.

- Identitas pengguna selalu diambil dari sesi di server. Jangan menerima `user_id`, `spreadsheet_id`, atau token dari client.
- Semua akses Sheet lewat satu fungsi di `src/server/google/` yang mengambil koneksi berdasarkan sesi. Tidak ada jalan lain.
- Cache di server memakai kunci yang memuat ID pengguna. Jawaban API pribadi memakai `Cache-Control: private, no-store`.
- IndexedDB di HP dipisah per ID pengguna, karena satu HP bisa dipakai dua akun. Jawaban server, termasuk yang gagal, menyebut ID pemiliknya, dan app membuang jawaban yang bukan milik akun di layar.
- Setiap permintaan POST yang memakai `actionRoute` menyebut pemilik layar lewat header. Server menolak sebelum membaca atau menulis kalau pemiliknya bukan pengguna sesi, supaya tab lama tidak mengubah data akun yang baru masuk. Nilai ini hanya syarat tambahan, dan akses tetap ditentukan sesi. Di komponen, pakai `postAs`.
- Data keuangan di HP dihapus saat keluar dan setiap kali layar masuk tampil, karena sesi bisa habis tanpa tombol Keluar. Pengecualiannya catatan yang belum terkirim: kalau sesi habis sendiri, catatan itu tetap ada tanpa ditampilkan, dan baru dikirim setelah akun yang sama masuk lagi. Tab lain ikut diberi tahu di layar mana pun, dan pembacaan yang masih berjalan tidak boleh menyimpan data lagi.
- Setiap route pribadi punya test: pengguna A tidak bisa membaca atau mengubah milik pengguna B.
- Tidak ada halaman admin yang menampilkan keuangan pengguna.

## Login dan koneksi Google

1. **Login:** Supabase Auth dengan Google, hanya identitas dasar.
2. **Hubungkan Google Drive:** alur OAuth server sendiri dengan scope `openid email https://www.googleapis.com/auth/drive.file` dan akses offline. Pakai `state` dan PKCE.
3. Akun Google yang dihubungkan harus sama dengan akun login.
4. Refresh token dienkripsi dengan AES-256-GCM lewat modul crypto bawaan Node.js. Simpan versi kuncinya supaya kunci bisa diganti.
5. Access token hanya hidup di server dan tidak disimpan ke database.
6. Kalau Google menjawab `invalid_grant`, tandai koneksi terputus dan minta pengguna menghubungkan ulang. Jangan menghapus data atau membuat Sheet baru.

## Membuat Sheet otomatis

```
My Drive
  Sisain
    Keuangan <nama depan>
```

- Satu spreadsheet untuk seterusnya, bukan per bulan atau per tahun.
- App mengenali file dari ID, bukan nama atau lokasi. Pengguna bebas mengganti nama dan memindahkannya.
- Template dibuat dari kode, bukan menyalin file template, karena `drive.file` tidak memberi akses ke file template.
- Folder dan file diberi `appProperties` berisi penanda app.
- Pembuatan harus aman diulang: simpan setiap ID begitu jadi, dan sebelum membuat, cari file dengan penanda yang sama. Dua klik atau koneksi putus tidak boleh menghasilkan dua file.
- Zona waktu dan locale Sheet diisi saat dibuat. Locale-nya `in_ID`. Di locale ini jam diketik `12:40` dan tampil `12.40`, sedangkan `9.05` dibaca Google sebagai tanggal (dicek 2026-12-27).
- Kolom TRUE atau FALSE tidak memakai kotak centang. Google mengisi kotak centang dengan FALSE di semua baris, sehingga baris kosong terbaca berisi (dicek 2026-12-27).

| Kondisi file | Tindakan |
| --- | --- |
| Ada di Sampah | Tawarkan memulihkan |
| Terhapus permanen | Jelaskan, lalu tawarkan membuat baru |
| Tab atau kolom wajib hilang | Sebutkan yang hilang, tawarkan memperbaiki tanpa menyentuh data lain |
| Akses dicabut | Minta menghubungkan ulang |

Perilaku Google yang sudah dicek di file asli, 2026-12-27:

- Status file ditanyakan ke Drive, bukan Sheets. Sheets API masih membuka file di Sampah dan file yang baru dihapus permanen.
- File di dalam folder yang masuk Sampah baru berstatus Sampah setelah beberapa detik, begitu juga saat dipulihkan. Untuk file di folder Sisain, status foldernya yang dipercaya.
- Setelah izin dicabut, lewat app maupun dari halaman akun Google, lalu dihubungkan ulang, file lama tetap bisa dibuka dan penandanya tetap terbaca.
- Memulihkan file yang ikut masuk Sampah bersama folder lain memindahkannya ke My Drive.

## Isi Google Sheet

| Tab | Kolom utama |
| --- | --- |
| Transaksi | `id`, `tanggal`, `jenis`, `nominal`, `akun_asal`, `akun_tujuan`, `kategori`, `metode`, `jam`, `kaitan`, `grup`, `mulai_periode`, `catatan`, `cek` |
| Akun | `nama`, `tipe`, `saldo_awal`, `tanggal_saldo_awal`, `ikut_dihitung` |
| Kategori | `nama`, `arah` (masuk atau keluar), `budget` |
| Tagihan | `id`, `nama`, `nominal`, `tanggal_jatuh_tempo`, `aktif`. Mulai skema versi 2: `kategori`, `berulang`, dan `tiap_tanggal` |
| Cicilan | `id`, `transaksi_id`, `ke`, `pokok`, `biaya`, `jatuh_tempo`, `status` |
| Utang Piutang | `id`, `orang`, `arah`, `nominal`, `jatuh_tempo`, `sisa` |
| Rencana | `id`, `nama`, `tipe`, `target`, `tenggat`, `jatah_periode`, dan item |
| Rencana Bersama | Salinan dari Supabase, hanya untuk dilihat |
| Dashboard | Rumus dan grafik |
| `_meta` | Versi skema dan perkiraan gajian. Tersembunyi |

- `kaitan` berformat `tagihan:<id>:<YYYY-MM>`, `cicilan:<id>`, `rencana:<id>`, `orang:<id>`, atau `transaksi:<id>` untuk refund.
- Baca kolom berdasarkan nama header, bukan urutan.
- Kolom `id`, `cek`, dan tab Rencana Bersama diberi proteksi peringatan. Pengguna adalah pemilik file, jadi proteksi tidak bisa benar-benar mengunci. App harus tetap aman kalau isinya diubah.
- `_meta` menyimpan versi skema. Perubahan struktur butuh migrasi per file yang aman diulang, karena Sheet setiap pengguna bisa berada di versi berbeda.
- Perkiraan gajian di `_meta` dibaca bersama tab lain. Isi yang bukan tanggal dianggap belum diisi. Gaji dan perkiraannya ditulis dalam satu batch.
- Migrasi dijalankan di dalam kunci, dalam satu batch yang juga menaikkan versinya. Kolom hanya ditambah di paling kanan, supaya app versi lama tetap bisa membaca.
- Migrasi ke versi 2 berjalan bersama penyimpanan tagihan pertama dari app, bukan saat Sheet dibaca. Kolom baru yang belum ada tidak menghalangi pembacaan, karena sel kosong punya arti bawaan.
- `tiap_tanggal` hanya diisi kalau tanggal tagihan tidak ada di bulan jatuh tempo pertamanya, misalnya tanggal 31 di Februari. Nilainya hanya dipakai kalau `tanggal_jatuh_tempo` adalah hari terakhir bulan itu.

### Edit manual

Saat membaca Sheet, server:

1. Mengisi ID untuk baris berisi data yang belum punya ID.
2. Mengganti ID baris salinan kalau ada ID dobel.
3. Memeriksa setiap baris dan melaporkan yang bermasalah tanpa menghitungnya.
4. Mengenali penghapusan dari ID yang tidak ada lagi.

## Laporan PDF

- Dibuat di HP dengan `@react-pdf/renderer`, tanpa server. Contoh di `design/laporan/` dibuat dengan versi 4.9.2 dan React 19.
- Muat library hanya saat pengguna membuka Laporan PDF, supaya app tetap ringan. Kalau pembuatan membuat layar macet, pindahkan ke Web Worker.
- Font wajib TTF atau WOFF dan disimpan di app sendiri. File WOFF2 tidak bisa dipakai library ini.
- Pembuatan dan pembagian adalah dua tombol terpisah. iOS hanya mengizinkan menu Bagikan langsung setelah sentuhan pengguna.
- Pakai `navigator.canShare({ files })` sebelum `navigator.share`. Kalau tidak didukung, sediakan unduhan biasa.
- File hanya ada di memori dan dilepas saat layar ditutup. Jangan kirim isi laporan ke log atau analytics.
- Nama file: `Sisain <isi> <dari> sampai <sampai>.pdf`.

## Baca dan tulis

- Riwayat difilter di HP dari data yang sudah diambil, jadi tidak menambah permintaan ke Google. Tampilkan bertahap, 50 baris sekali muat.
- Satu refresh memakai satu `batchGet` untuk semua tab yang dibutuhkan.
- Satu kejadian ditulis dalam satu `batchUpdate`, termasuk yang menyentuh dua tab, supaya berhasil atau gagal bersama.
- Penulisan ke satu Sheet diantrekan per pengguna memakai kunci di Postgres.
- Sebelum menambah, periksa apakah ID sudah ada. Isi sama berarti sukses. Isi berbeda berarti `CONFLICT`.
- Kalau jawaban Google tidak jelas, misalnya timeout, baca ulang ID sebelum mencoba lagi.
- Sebelum mengubah atau menghapus, cari ulang barisnya berdasarkan ID di dalam kunci, lalu bandingkan isinya dengan yang terakhir dilihat pengguna. HP mengirim isi itu, bukan nomor baris. Kalau berbeda, server tidak menulis dan mengirim catatan terbaru.
- Mengubah hanya menulis sel yang berbeda, supaya rumus, format, dan kolom tambahan pengguna tidak tersentuh. Menghapus baris ada di urutan terakhir batch, dari bawah ke atas.
- Sheets API tidak bisa mengunci edit manual yang terjadi pada detik yang sama. Setelah mengubah atau menghapus, Sheet dibaca lagi: hasilnya harus sesuai dan ID lain harus tetap ada. Kalau tidak, pengguna diperingatkan dan diarahkan ke riwayat versi Google Sheet.
- Ubah dan hapus butuh internet dan tidak pernah masuk antrean.
- ID catatan dibuat sekali di HP dan dipakai lagi saat kiriman diulang. Baris biaya memakai ID yang sama ditambah `-biaya`.
- Jawaban penyimpanan memuat catatan terbaru, jadi HP tidak membaca Sheet sekali lagi. Pembacaan yang dimulai sebelum penyimpanan selesai diulang, supaya catatan baru tidak hilang dari layar.
- Kategori "Biaya admin", "Bonus", dan "Tidak tercatat" ditambahkan bersama pemakaian pertamanya kalau Sheet belum memilikinya.
- Semua penambahan isi Sheet lewat `changeLedger`: dikunci, dibaca ulang, diputuskan dari isi terbaru, lalu ditulis dalam satu batch.
- Tambah akun hanya menambah baris di tab Akun. Karena tab itu tidak punya ID, kiriman ulang dikenali dari nama, tipe, saldo, dan tanggal yang sama.
- Cocokkan saldo mengirim saldo yang dilihat pengguna. Server menolaknya kalau saldo di Sheet sudah berbeda, supaya selisih yang basi tidak tertulis.
- Teks pengguna ditulis sebagai nilai mentah, supaya isi yang diawali `=` tidak menjadi rumus.

### Kuota

Dicek 2026-12-27: Sheets API membatasi baca dan tulis masing-masing 300 permintaan per menit untuk seluruh app dan 60 per pengguna.

- Tampilkan data tersimpan dulu, lalu refresh saat app dibuka atau diminta. Tidak ada polling.
- Untuk jawaban 429, coba lagi dengan jeda yang makin panjang dan acak.
- Catat jumlah permintaan per menit tanpa isi data. Tinjau arsitektur kalau puncaknya melewati 60% kuota.

## Supabase

| Tabel | Isi |
| --- | --- |
| `profiles` | Nama, zona waktu |
| `google_connections` | Refresh token terenkripsi, ID folder, ID spreadsheet, status, langkah dan kunci pembuatan Sheet |
| `plans` | Rencana bersama dan pembuatnya |
| `plan_members` | Nama, pengguna (kosong untuk penyetor tanpa app), peran, dan status aktif |
| `plan_items` | Item, estimasi, dan jatuh tempo |
| `plan_entries` | `setor` dan `pindah`: penyetor, pemegang lama, pemegang baru, pencatat, nominal, status |
| `plan_entry_events` | Riwayat konfirmasi, penolakan, dan pembatalan. Hanya bisa ditambah |
| `plan_payments` | Pembayaran ke vendor dan siapa pembayarnya |
| `payment_allocations` | Bagian tiap penyetor yang terpakai di satu pembayaran |
| `invitations` | Hash token, peran, kedaluwarsa, waktu dipakai, waktu dibatalkan |
| `sheet_outbox` | Penulisan ke Sheet yang belum berhasil, per pengguna |

- Nominal memakai `bigint` dengan batas lebih dari 0.
- RLS aktif di semua tabel. `google_connections`, `invitations`, dan `sheet_outbox` tidak bisa dibaca dari client.
- Client hanya membaca tabel Rencana. Semua penulisan lewat fungsi database yang memeriksa peran, pemegang, dan saldo dalam satu transaksi.
- Status awal entri ditentukan database: sah kalau pencatat adalah pemegang penerima, selain itu menunggu.
- Konfirmasi dan penolakan hanya oleh pemegang penerima.
- Pembatalan entri hanya oleh pencatatnya atau pemilik Rencana, dan ditolak kalau dananya sudah terpakai.
- Pembayaran mengunci dana milik pembayar supaya dua pembayaran bersamaan tidak memakai dana yang sama.
- Anggota yang masih memegang dana tidak bisa dikeluarkan.

### Undangan

1. Server membuat token acak minimal 32 byte dan menyimpan hash-nya saja.
2. Token dikirim lewat link dan ditampilkan satu kali.
3. Penerima login dengan Google. Undangan diterima dalam satu transaksi database.
4. Token ditolak kalau sudah dipakai, lewat 7 hari, atau dibatalkan. Pesannya sama untuk semua sebab.
5. Menerima undangan tidak meminta izin Drive. Tawaran membuat tracker sendiri muncul terpisah dan bisa dilewati.

### Rencana bersama ke Sheet pribadi

1. Dalam satu transaksi: simpan kejadian Rencana dan tambahkan baris `sheet_outbox` untuk setiap peserta yang uangnya terpengaruh dan punya tracker.
2. Server menulis ke Sheet peserta itu dengan ID yang diturunkan dari ID kejadian dan ID peserta. Barisnya mengikuti `docs/RULES.md`.
3. Kejadian yang menyentuh akun likuid seseorang menunggu orang itu memilih akunnya.
4. Yang gagal dicoba lagi saat pemilik Sheet membuka app dan lewat cron harian. Koneksi terputus tidak menghapus antrean.

## Offline dan iPhone

- Belanja, tarik tunai, uang masuk, dan pindah antar akun selalu masuk antrean IndexedDB dulu, lalu dikirim berurutan. Pemicunya: setelah mencatat, app dibuka, kembali ke depan, kembali online, atau diminta. Jangan bergantung pada Background Sync.
- Form menunggu jawaban paling lama 5 detik. Setelah itu catatan dianggap tersimpan di HP, dan pengirimannya lanjut di belakang.
- Kegagalan jaringan menghentikan antrean sampai pemicu berikutnya. Catatan yang ditolak ditandai dengan alasannya, dilewati, tidak dihitung, dan ditangani di layar Perlu dicek.
- Service worker hanya menyimpan halaman statis `/app/offline` dan file statisnya, diambil tanpa cookie. Halaman `/app` dari server, `/api`, dan `/auth` tidak pernah disimpan.
- Internet selalu dicoba dulu. `/app/offline` tampil di alamat mana pun saat server tidak bisa dihubungi, dan isinya dari IndexedDB. Tanpa internet sesi tidak bisa diperiksa, jadi data terakhir tampil sampai pengguna keluar.
- Tambah akun, tagihan, bayar tagihan, dan cocokkan saldo butuh internet dan tidak pernah masuk antrean. Cocokkan saldo mengirim antrean lebih dulu.
- Layar baru yang harus bisa dibuka offline didaftarkan di `offline-screen.tsx`.
- Kalau antrean belum kosong saat logout, beri tahu pengguna dulu. Setelah itu data di HP dihapus.
- Perangkat acuan: iPhone 13 dengan Safari, dipasang lewat Add to Home Screen. Minimum Safari 16.4 sesuai kebutuhan Next.js (dicek 2026-12-27).
- Penyimpanan app di Home Screen terpisah dari Safari, jadi pengguna login lagi satu kali setelah memasang.
- Login dan izin Google memakai redirect di halaman yang sama, bukan popup. Uji dari ikon Home Screen.
- Link undangan bisa terbuka di browser, bukan di app yang terpasang. Alurnya harus selesai penuh di browser.
- iOS bisa menghapus penyimpanan web, jadi antrean offline hanya penampungan sementara.

## Landing page dan pemasangan

| Alamat | Isi | Login |
| --- | --- | --- |
| `/` | Landing page | Tidak |
| `/privasi`, `/ketentuan` | Kebijakan privasi dan ketentuan layanan | Tidak |
| `/undangan/...` | Penerimaan undangan | Google |
| `/app` | Aplikasi | Google |

- Manifest memakai nama "Sisain", `theme_color` `#1e6fd9`, `background_color` `#f4f6f9`, dan ikon dari `public/icons/`: 192 dan 512 dengan purpose `any`, `maskable-512` dengan purpose `maskable`, serta `apple-touch-icon` lewat tag link.
- Manifest memakai `start_url` dan `scope` yang membuka `/app`, dengan `id` tetap supaya pembaruan tidak dianggap app baru. Alur login dan OAuth harus tetap berjalan di dalam app yang terpasang.
- `/` tidak mengalihkan pengunjung otomatis, karena Google meminta halaman utama yang bisa dibaca tanpa login. Pengguna yang sudah login melihat tombol "Buka app".
- Landing page statis dan tidak memuat kode app, supaya ringan dan hemat kuota.

| Kondisi | Tombol Pasang |
| --- | --- |
| Browser menyediakan dialog pemasangan | Buka dialog itu |
| iPhone atau iPad | Tampilkan panduan Share, Add to Home Screen |
| Browser bawaan WhatsApp, Instagram, dan sejenisnya | Minta pengguna membuka link di Safari atau Chrome |
| Sudah terpasang dan terbuka sebagai app | Sembunyikan |
| Lainnya | Panduan lewat menu browser, dan tombol "Buka di browser" |

Deteksi dari kemampuan browser lebih dulu. Pakai user agent hanya untuk memilih panduan.

### Domain

- Production memakai subdomain dari `edanararrasyid.my.id`, usulan: `sisain.edanararrasyid.my.id`, diarahkan ke Vercel.
- Jangan memakai alamat `vercel.app` untuk production. Google meminta halaman utama di domain yang dimiliki dan sudah diverifikasi di Search Console.
- Halaman utama, privasi, ketentuan, dan redirect OAuth memakai domain yang sama.

### Batas paket gratis

Dicek 2026-12-27. Cek ulang sebelum dibuka ke umum.

| Layanan | Batas | Kalau lewat |
| --- | --- | --- |
| Vercel Hobby | 100 GB transfer, 1 juta pemanggilan fungsi, dan 4 jam CPU aktif per bulan | App bisa dijeda |
| Supabase Free | 2 project aktif, 500 MB database, dan 50.000 pengguna aktif per bulan | Layanan dibatasi. Project juga dijeda kalau hampir tidak ada aktivitas selama seminggu |
| Google API | Lihat bagian Kuota | Permintaan ditahan. Jangan mengaktifkan Scaled Tier |

- Cron harian yang membaca database ikut menjaga aktivitas Supabase, tetapi bukan jaminan.
- Paket gratis Vercel perlu dicek untuk ketentuan non-komersial sebelum menambah donasi, iklan, atau pembayaran apa pun.
- Pantau pemakaian. Beri tahu pemilik saat salah satu batas mencapai 70%.

## Keamanan dan privasi

- Server memegang izin ke Sheet semua pengguna, jadi kebocoran kunci berdampak ke semua orang. Batasi akses ke environment production.
- Jangan mencatat nominal, catatan, email, token, atau secret di log.
- Batasi jumlah permintaan untuk login, undangan, pembuatan Sheet, dan penulisan.
- **Putuskan Google:** cabut token di Google, lalu hapus dari database. Sheet tetap ada.
- **Hapus akun:** cabut token dan hapus data pribadi di Supabase. Sheet tetap di Drive pengguna. Di Rencana bersama, namanya diganti "Mantan anggota" supaya hitungan orang lain tidak rusak. Kalau dia masih memegang dana atau memiliki Rencana aktif, selesaikan dulu.

| Variabel | Rahasia |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Tidak |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Tidak |
| `SUPABASE_SECRET_KEY` | Ya |
| `GOOGLE_CLIENT_ID` | Tidak, hanya dipakai server |
| `GOOGLE_CLIENT_SECRET` | Ya |
| `TOKEN_ENCRYPTION_KEY` | Ya |
| `CRON_SECRET` | Ya |

Development dan production memakai project Google Cloud, project Supabase, dan kunci enkripsi yang berbeda.

## Google OAuth sebelum dibuka ke umum

- Status "Testing" dibatasi 100 pengguna yang didaftarkan manual, dan izinnya kedaluwarsa dalam 7 hari. Production harus berstatus "In production".
- `drive.file` termasuk non-sensitif, jadi hanya butuh verifikasi dasar. Jangan menambah scope Drive atau Sheets yang lebih luas.
- Verifikasi subdomain di Search Console dengan akun yang menjadi pemilik atau editor project Google Cloud, lalu ajukan verifikasi setelah semua halaman publik aktif.

## Pengujian

| Lapisan | Cara |
| --- | --- |
| `src/domain/` | Test runner bawaan Node.js dengan angka uji di `docs/RULES.md` |
| Sheet | Akun Google khusus test: buat, edit manual, paste, sortir, ID dobel, konflik, 429, file terhapus |
| Isolasi | Dua akun test di setiap route pribadi |
| RLS | Pemilik Rencana, anggota, pemantau, orang luar, dan anggota yang dikeluarkan |
| Alur utama | Lebar 360px di browser, lalu iPhone 13 dari ikon Home Screen, termasuk offline |

## Perlu dicek saat build

Jangan menebak. Cek dokumentasi resmi, lalu catat hasil dan tanggalnya di sini.

- Ukuran bundle `@react-pdf/renderer`, dan menu Bagikan untuk file PDF dari PWA di iPhone 13
- Batas paket gratis Supabase dan aturan jeda project yang tidak aktif
- Batas cron dan ketentuan pemakaian komersial di paket Vercel yang dipakai
- Syarat verifikasi OAuth terbaru
- Kewajiban perlindungan data pribadi yang berlaku di Indonesia sebelum menerima pengguna umum
