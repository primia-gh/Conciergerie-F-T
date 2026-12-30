-- À jouer APRÈS les migrations : droits par défaut de Supabase (les règles d'accès
-- par ligne restent seules à décider) et compte du Gérant d'essai.
grant usage on schema public, auth, storage to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
insert into auth.users (id, email) values ('11111111-1111-4111-8111-111111111111', 'gerant@exemple.fr') on conflict do nothing;
insert into public.profiles (id, role, first_name, email) values ('11111111-1111-4111-8111-111111111111', 'admin', 'Gérant', 'gerant@exemple.fr')
  on conflict (id) do update set role = 'admin', first_name = 'Gérant';
