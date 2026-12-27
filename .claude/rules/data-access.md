---
paths:
  - "src/server/**"
  - "src/app/api/**"
  - "supabase/**"
---

Baca `docs/ARCHITECTURE.md` sebelum mengubah file ini. Identitas selalu dari sesi, bukan dari client. Periksa hak akses di setiap route dan uji dengan dua akun. Penulisan harus aman diulang dengan ID yang sama. Perubahan struktur Sheet dan migrasi database butuh persetujuan pemilik. Jangan mencatat nominal, token, atau secret di log.
