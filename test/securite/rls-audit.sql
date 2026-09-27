-- Audit des règles d'accès (RLS) de la base — jeu « Droits d'accès » du cahier
-- des charges (§ Recette). À rejouer sur la base de travail, puis sur la
-- production avant toute mise en service, après chaque migration.
--
-- Lecture seule : ne modifie rien. Résultat attendu : que des lignes « OK », et
-- aucune ligne dans le complément.
--
-- Règles vérifiées :
--   1. pour chaque table de F&T : la sécurité par ligne (RLS) est activée, au
--      moins une règle existe, et TOUTES les règles exigent le rôle admin (le
--      Gérant) ; le journal `action` n'a AUCUNE règle d'écriture ;
--   2. `profiles` : chacun ne lit que sa ligne, seul le Gérant modifie, et
--      personne ne crée de profil par l'API (le déclencheur s'en charge).
-- Toute nouvelle table s'ajoute à la liste ci-dessous (règles du chantier).

with attendu(nom) as (
  values
    ('proprietaire'), ('bien_prospect'), ('logement'), ('secret_logement'),
    ('reservation'), ('voyageur'), ('message_agent'), ('action'), ('regle'),
    ('incident'), ('prestataire'), ('menage'), ('fiche_connaissance'),
    ('rendez_vous'), ('lien_acces'), ('demande')
),
etat as (
  select
    a.nom,
    c.relrowsecurity as rls,
    (select count(*) from pg_policies p
       where p.schemaname = 'public' and p.tablename = a.nom) as nb_policies,
    (select count(*) from pg_policies p
       where p.schemaname = 'public' and p.tablename = a.nom
         and (p.qual is null or p.qual !~ 'current_app_role\(\).*admin')) as policies_non_admin,
    (select count(*) from pg_policies p
       where p.schemaname = 'public' and p.tablename = a.nom
         and a.nom = 'action' and p.cmd <> 'SELECT') as ecritures_sur_le_journal
  from attendu a
  left join pg_class c
    on c.relname = a.nom and c.relnamespace = 'public'::regnamespace
)
select
  nom,
  rls,
  nb_policies,
  policies_non_admin,
  ecritures_sur_le_journal,
  case
    when rls is true
      and nb_policies > 0
      and policies_non_admin = 0
      and ecritures_sur_le_journal = 0
    then 'OK' else 'ECHEC'
  end as verdict
from etat
union all
select
  'profiles',
  c.relrowsecurity,
  (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = 'profiles'),
  (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = 'profiles'
     and p.cmd <> 'SELECT' and (p.qual is null or p.qual !~ 'current_app_role\(\).*admin')),
  (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = 'profiles'
     and p.cmd in ('INSERT', 'ALL')),
  case
    when c.relrowsecurity
      and exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = 'profiles'
                    and p.cmd = 'SELECT' and p.qual ~ 'auth\.uid\(\)')
      and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = 'profiles'
                        and p.cmd <> 'SELECT' and (p.qual is null or p.qual !~ 'current_app_role\(\).*admin'))
      and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = 'profiles'
                        and p.cmd in ('INSERT', 'ALL'))
    then 'OK' else 'ECHEC'
  end
from pg_class c
where c.relname = 'profiles' and c.relnamespace = 'public'::regnamespace
order by verdict desc, nom;

-- Complément : aucune table du schéma public ne doit être sans RLS
-- (résultat attendu : aucune ligne).
select c.relname as table_sans_rls
from pg_class c
where c.relnamespace = 'public'::regnamespace
  and c.relkind = 'r'
  and not c.relrowsecurity
order by 1;
