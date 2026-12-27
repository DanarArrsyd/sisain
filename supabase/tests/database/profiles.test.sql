begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', '{"full_name":"Akun A"}'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test', '{"full_name":"Akun B"}');

select is((select count(*)::int from public.profiles where name in ('Akun A', 'Akun B')), 2, 'profil dibuat saat mendaftar');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

select results_eq('select name from public.profiles', array['Akun A'], 'A hanya melihat profil A');
select is_empty($$select 1 from public.profiles where id = '00000000-0000-0000-0000-00000000000b'$$, 'A tidak bisa membaca profil B');
select throws_ok($$update public.profiles set name = 'x'$$, '42501', null, 'pengguna tidak bisa menulis profil langsung');
select throws_ok($$delete from public.profiles$$, '42501', null, 'pengguna tidak bisa menghapus profil langsung');

set local role anon;
select throws_ok('select * from public.profiles', '42501', null, 'tanpa login tidak bisa membaca profil');

select * from finish();
rollback;
