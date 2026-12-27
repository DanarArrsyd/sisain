begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a', 'a@example.test');
insert into public.google_connections (user_id, google_sub, refresh_token_encrypted, key_version)
values ('00000000-0000-0000-0000-00000000000a', 'sub-a', 'rahasia', 1);

select ok((select relrowsecurity from pg_class where oid = 'public.google_connections'::regclass), 'RLS aktif');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select throws_ok('select * from public.google_connections', '42501', null, 'pengguna tidak bisa membaca token, termasuk miliknya');
select throws_ok($$update public.google_connections set status = 'disconnected'$$, '42501', null, 'pengguna tidak bisa mengubah koneksi');

set local role anon;
select throws_ok('select * from public.google_connections', '42501', null, 'tanpa login tidak bisa membaca token');

set local role service_role;
select is((select count(*)::int from public.google_connections), 1, 'server bisa membaca koneksi');

reset role;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select is((select count(*)::int from public.google_connections where google_sub = 'sub-a'), 0, 'koneksi ikut terhapus bersama akun');

select * from finish();
rollback;
