create table public.google_connections (
  user_id uuid primary key references auth.users (id) on delete cascade,
  google_sub text not null,
  refresh_token_encrypted text not null,
  key_version smallint not null check (key_version > 0),
  status text not null default 'connected' check (status in ('connected', 'disconnected')),
  folder_id text,
  spreadsheet_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Tanpa policy: tabel ini hanya untuk server lewat secret key.
alter table public.google_connections enable row level security;

revoke all on public.google_connections from anon, authenticated;
grant select, insert, update, delete on public.google_connections to service_role;
