-- Sécurité du socle F&T : rôle du compte connecté, création automatique du
-- profil, règles d'accès (RLS), journal en écriture seule, dates de mise à jour.
-- Reprend, pour F&T seul, les protections des migrations 0002 à 0027 de
-- l'ancienne base commune avec Premium (historique sur la branche master).

-- === Rôle du compte connecté ===
-- Lit le rôle sans provoquer de récursion RLS sur `profiles` (SECURITY DEFINER
-- contourne la RLS de la table qu'elle lit). Ne renvoie que le rôle de
-- l'appelant lui-même : aucune donnée d'un autre compte.
create or replace function public.current_app_role()
returns public.role
language sql
security definer
stable
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

-- Toutes les règles d'accès l'appellent pour chaque utilisateur connecté : elle
-- reste exécutable par `authenticated`, jamais par un visiteur anonyme.
revoke execute on function public.current_app_role() from public;
revoke execute on function public.current_app_role() from anon;
grant execute on function public.current_app_role() to authenticated;

-- === Profil créé à chaque nouveau compte ===
-- SÉCURITÉ : le rôle est TOUJOURS « en_attente » (aucun accès), jamais lu dans
-- les métadonnées fournies à l'inscription. Seul le Gérant, ou une commande SQL
-- de l'administrateur de la base, passe un compte en « admin ».
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, email, first_name, last_name)
  values (
    new.id,
    'en_attente',
    new.email,
    new.raw_user_meta_data ->> 'first_name',
    new.raw_user_meta_data ->> 'last_name'
  );
  return new;
end;
$$;

-- Appelée seulement par le déclencheur système, jamais par l'API.
revoke execute on function public.handle_new_user() from public;
revoke execute on function public.handle_new_user() from anon;
revoke execute on function public.handle_new_user() from authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- === Règles d'accès (RLS) ===
-- Refus par défaut. Seule la session du Gérant (rôle admin) lit et écrit. Les
-- traitements sans session (assistant, guide voyageur, portail propriétaire,
-- formulaire d'estimation, tâche planifiée) passent par la clé de service côté
-- serveur, avec leur propre contrôle, chacun documenté dans DECISIONS.md.

-- profiles : chacun lit sa propre ligne (le site en a besoin pour connaître son
-- rôle) ; seul le Gérant en modifie. Aucune création par l'API : le profil naît
-- du déclencheur ci-dessus. Un compte en attente ne peut donc pas se donner un rôle.
alter table public.profiles enable row level security;
create policy "profiles_select" on public.profiles for select
using (id = auth.uid() or public.current_app_role() = 'admin');
create policy "profiles_update_admin" on public.profiles for update
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

alter table public.proprietaire enable row level security;
create policy "proprietaire_admin_all" on public.proprietaire for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

alter table public.bien_prospect enable row level security;
create policy "bien_prospect_admin_all" on public.bien_prospect for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

alter table public.logement enable row level security;
create policy "logement_admin_all" on public.logement for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

-- Codes d'accès chiffrés : jamais lus par l'assistant (voir lib/agent/fiches.ts).
alter table public.secret_logement enable row level security;
create policy "secret_logement_admin_all" on public.secret_logement for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

alter table public.reservation enable row level security;
create policy "reservation_admin_all" on public.reservation for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

alter table public.voyageur enable row level security;
create policy "voyageur_admin_all" on public.voyageur for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

alter table public.message_agent enable row level security;
create policy "message_agent_admin_all" on public.message_agent for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

-- Journal : lecture par le Gérant uniquement, aucune règle d'écriture (les
-- insertions passent par la clé de service côté serveur).
alter table public.action enable row level security;
create policy "action_admin_select" on public.action for select
using (public.current_app_role() = 'admin');

alter table public.regle enable row level security;
create policy "regle_admin_all" on public.regle for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

alter table public.incident enable row level security;
create policy "incident_admin_all" on public.incident for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

alter table public.prestataire enable row level security;
create policy "prestataire_admin_all" on public.prestataire for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

alter table public.menage enable row level security;
create policy "menage_admin_all" on public.menage for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

alter table public.fiche_connaissance enable row level security;
create policy "fiche_connaissance_admin_all" on public.fiche_connaissance for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

alter table public.rendez_vous enable row level security;
create policy "rendez_vous_admin_all" on public.rendez_vous for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

alter table public.lien_acces enable row level security;
create policy "lien_acces_admin_all" on public.lien_acces for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

alter table public.demande enable row level security;
create policy "demande_admin_all" on public.demande for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

-- === Journal en écriture seule ===
-- « Jamais modifiable après écriture » (cahier des charges), imposé par la base
-- elle-même : aucun update, delete ni truncate, quel que soit le rôle, même la
-- clé de service. Un effacement RGPD devra désactiver ce déclencheur le temps
-- de l'opération, puis le remettre (DECISIONS.md).
create or replace function public.interdire_modification_journal()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Le journal (table action) est en écriture seule : % refusé.', tg_op
    using errcode = 'integrity_constraint_violation';
end;
$$;

create trigger action_journal_lecture_seule_row
before update or delete on public.action
for each row execute function public.interdire_modification_journal();

create trigger action_journal_lecture_seule_truncate
before truncate on public.action
for each statement execute function public.interdire_modification_journal();

-- === Date de dernière modification ===
-- Tenue par la base plutôt que par chaque écriture du site.
create or replace function public.maj_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'proprietaire', 'bien_prospect', 'logement', 'secret_logement', 'reservation',
    'voyageur', 'regle', 'incident', 'prestataire', 'menage', 'fiche_connaissance',
    'rendez_vous', 'demande'
  ] loop
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.maj_updated_at()',
      t || '_maj_updated_at', t
    );
  end loop;
end $$;
