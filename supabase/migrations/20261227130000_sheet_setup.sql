-- Langkah berikutnya yang harus dikerjakan, dan kunci supaya dua permintaan
-- dari pengguna yang sama tidak membuat file bersamaan.
alter table public.google_connections
  add column setup_step text not null default 'folder'
    check (setup_step in ('folder', 'file', 'tabs', 'dashboard', 'done')),
  add column setup_locked_until timestamptz;
