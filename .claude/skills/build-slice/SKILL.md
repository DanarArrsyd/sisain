---
name: build-slice
description: Mengerjakan satu potongan fitur Sisain dari rencana sampai terbukti selesai. Pakai saat diminta membangun, melanjutkan, atau menyelesaikan tahap atau fitur di repo ini.
---

# Build slice

Satu slice adalah satu alur yang bisa dipakai pengguna dari ujung ke ujung, misalnya "catat belanja cash". Bukan satu lapisan seperti "buat semua komponen".

## 1. Pahami

1. Baca `docs/PROGRESS.md` dan kriteria tahap aktif di `docs/PRD.md`.
2. Kalau status PRD belum "Disetujui", berhenti dan beri tahu pemilik.
3. Baca dokumen yang disentuh slice ini. Periksa kode yang sudah ada.
4. Untuk UI, cari layarnya di `design/screens/README.md` dan buka semua PNG yang terkait, termasuk keadaan kosong dan gagal.

## 2. Rencanakan

Tulis rencana singkat, lalu tunggu persetujuan:

- Hasil yang akan terlihat pengguna, beserta nama gambar acuannya
- File yang dibuat atau diubah
- Baris angka uji di `docs/RULES.md` yang berlaku
- Yang sengaja tidak dikerjakan
- Package, perubahan Sheet, atau migrasi yang butuh izin

## 3. Bangun

Urutannya:

1. Test di `src/domain/` untuk aturan uang. Pastikan gagal dulu.
2. Fungsi domain sampai test lulus.
3. Migrasi Supabase atau perubahan template Sheet.
4. Route server dengan validasi dan pemeriksaan akses.
5. UI beserta keadaan kosong, memuat, gagal, dan offline.

Lewati langkah yang tidak disentuh slice ini.

## 4. Buktikan

- [ ] Typecheck, lint, dan test lulus
- [ ] Alur dijalankan di browser pada lebar 360px
- [ ] Data yang tertulis di Sheet akun test dicek langsung
- [ ] Pengiriman ulang tidak membuat data dobel
- [ ] Akses diuji dengan akun kedua yang tidak berhak
- [ ] Untuk UI: screenshot 390 x 844 dibandingkan dengan PNG acuan
- [ ] Untuk UI: Delivery Gate `antislop` dilaporkan

Untuk poin yang tidak berlaku, tulis alasannya. Untuk poin yang gagal, perbaiki atau laporkan. Jangan menandai selesai.

## 5. Tutup

1. Perbarui `docs/PROGRESS.md`.
2. Perbarui dokumen lain kalau perilakunya berubah dan sudah disetujui.
3. Laporkan hasil, bukti, dan risiko yang tersisa. Lalu berhenti, jangan lanjut ke slice berikutnya.
