-- Verrous en base sur ce qu'un utilisateur peut écrire dans ses propres lignes.
--
-- Faille constatée le 2026-09-26 : les règles RLS « modifier sa propre ligne »
-- (0002) disent QUELLES lignes on peut modifier, pas QUELLES colonnes. En
-- appelant l'API de Supabase directement (sans passer par le site), n'importe
-- quel compte pouvait donc :
--   - se donner le rôle « admin » (profiles.role) ;
--   - choisir la priorité, le statut ou le concierge de sa demande, et
--     dépasser la limite de sa formule (requests) ;
--   - changer le prix ou le nom d'une option proposée (proposal_options) ;
--   - se rattacher un ancien abonnement (client_profiles.subscription_id) ;
--   - réécrire un message (messages), ou le statut et la commission de sa
--     fiche partenaire (partners).
--
-- Principe : un déclencheur BEFORE par table laisse passer les appelants de
-- confiance (clé de service, éditeur SQL, fonctions SECURITY DEFINER comme
-- handle_new_user, et les comptes admin) ; pour les autres, seules les
-- colonnes que le site modifie réellement peuvent changer. Une colonne
-- ajoutée plus tard est donc interdite par défaut aux utilisateurs.
-- Contrôle : test/securite/droits-utilisateurs.sql (à rejouer après migration).

-- Appelant de confiance : tout ce qui n'est pas une requête d'API d'un
-- utilisateur connecté ou anonyme, ou un compte admin. SECURITY INVOKER
-- volontairement : `current_user` doit être celui de l'appelant.
create or replace function public.appelant_de_confiance()
returns boolean
language plpgsql
stable
set search_path = public
as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return true;
  end if;
  return coalesce(public.current_app_role() = 'admin', false);
end;
$$;

-- Vrai si, hors des colonnes autorisées, l'ancienne et la nouvelle ligne sont identiques.
create or replace function public.seules_colonnes_modifiees(ancien jsonb, nouveau jsonb, autorisees text[])
returns boolean
language sql
immutable
set search_path = public
as $$
  select (ancien - autorisees) = (nouveau - autorisees)
$$;

-- Formule d'un client (priorité et limite mensuelle), d'après la même règle
-- que src/server/subscriptions/quota.ts : l'abonnement rattaché, sinon Free.
-- SECURITY DEFINER pour lire plans/subscriptions sans dépendre de la RLS ;
-- ne répond que pour soi-même (ou pour un appelant de confiance). Rangée dans
-- le schéma `prive`, que l'API de Supabase n'expose pas : on ne peut pas
-- l'appeler en RPC, seulement depuis le déclencheur de `requests`.
create schema if not exists prive;
revoke all on schema prive from public, anon;
grant usage on schema prive to authenticated;

create or replace function prive.formule_du_client(p_client uuid, out priorite text, out limite integer)
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(p.features ->> 'priority', 'normal'), p.request_limit
  from public.plans p
  where p.id = coalesce(
    (select s.plan_id
       from public.client_profiles cp
       join public.subscriptions s on s.id = cp.subscription_id
      where cp.profile_id = p_client),
    (select id from public.plans where code = 'free')
  )
  and (p_client = auth.uid() or public.current_app_role() = 'admin' or auth.uid() is null)
$$;

revoke execute on function prive.formule_du_client(uuid) from public, anon;
grant execute on function prive.formule_du_client(uuid) to authenticated;

-- === profiles : jamais son propre rôle ===
create or replace function public.verrou_profiles()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if public.appelant_de_confiance() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.role is distinct from 'client' then
      raise exception 'Création refusée : un compte commence toujours client.' using errcode = '42501';
    end if;
    return new;
  end if;

  -- Ce que le site modifie : nom, téléphone, e-mail, langue, photo, suppression du compte.
  if not public.seules_colonnes_modifiees(
    to_jsonb(old), to_jsonb(new),
    array['first_name', 'last_name', 'phone', 'avatar_url', 'locale', 'email', 'deleted_at', 'updated_at']
  ) then
    raise exception 'Modification refusée : ce champ du compte ne se change pas ainsi.' using errcode = '42501';
  end if;

  -- Un compte supprimé le reste.
  if old.deleted_at is not null and new.deleted_at is distinct from old.deleted_at then
    raise exception 'Modification refusée : ce compte est supprimé.' using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists verrou_profiles on public.profiles;
create trigger verrou_profiles
  before insert or update on public.profiles
  for each row execute function public.verrou_profiles();

-- === requests : le client crée et répond, rien d'autre ===
-- Les concierges (personnel) ne sont pas concernés : ils prennent en charge et
-- font avancer les demandes (voir server/requests et server/proposals).
create or replace function public.verrou_requests()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_role public.role := public.current_app_role();
  v_formule record;
  v_utilisees integer;
begin
  if public.appelant_de_confiance() or v_role in ('concierge', 'partner') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- Une demande part toujours « nouvelle », sans concierge, avec la priorité
    -- de la formule (« réponse prioritaire ») et dans la limite du mois (UTC,
    -- comme quota.ts).
    select * into v_formule from prive.formule_du_client(new.client_id);
    new.status := 'NEW';
    new.concierge_id := null;
    new.priority := case
      when v_formule.priorite in ('low', 'normal', 'high', 'urgent') then v_formule.priorite::public.priority
      else 'normal'
    end;
    if v_formule.limite is not null then
      select count(*) into v_utilisees
        from public.requests r
       where r.client_id = new.client_id
         and r.created_at >= (date_trunc('month', now() at time zone 'utc') at time zone 'utc');
      if v_utilisees >= v_formule.limite then
        raise exception 'Création refusée : limite de la formule atteinte ce mois-ci.' using errcode = '42501';
      end if;
    end if;
    return new;
  end if;

  -- Mise à jour par le client : seul le statut change, pour répondre à une proposition
  -- (respondToProposal : WAITING_CLIENT → ACCEPTED → BOOKING, ou → REJECTED).
  if not public.seules_colonnes_modifiees(to_jsonb(old), to_jsonb(new), array['status', 'updated_at']) then
    raise exception 'Modification refusée : seul le concierge fait évoluer cette demande.' using errcode = '42501';
  end if;
  if new.status is distinct from old.status and not (
    (old.status = 'WAITING_CLIENT' and new.status in ('ACCEPTED', 'REJECTED', 'BOOKING'))
    or (old.status = 'ACCEPTED' and new.status = 'BOOKING')
  ) then
    raise exception 'Modification refusée : changement de statut non autorisé.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists verrou_requests on public.requests;
create trigger verrou_requests
  before insert or update on public.requests
  for each row execute function public.verrou_requests();

-- === proposals : le client ne change que le statut (accepter / refuser) ===
create or replace function public.verrou_proposals()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if public.appelant_de_confiance() or public.current_app_role() is distinct from 'client' then
    return new;
  end if;
  if not public.seules_colonnes_modifiees(to_jsonb(old), to_jsonb(new), array['status']) then
    raise exception 'Modification refusée : le client ne fait que répondre à la proposition.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists verrou_proposals on public.proposals;
create trigger verrou_proposals
  before update on public.proposals
  for each row execute function public.verrou_proposals();

-- === proposal_options : le client ne change que son choix et son commentaire ===
create or replace function public.verrou_proposal_options()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if public.appelant_de_confiance() or public.current_app_role() is distinct from 'client' then
    return new;
  end if;
  if not public.seules_colonnes_modifiees(to_jsonb(old), to_jsonb(new), array['is_selected', 'client_feedback']) then
    raise exception 'Modification refusée : le contenu d''une option est fixé par le concierge.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists verrou_proposal_options on public.proposal_options;
create trigger verrou_proposal_options
  before update on public.proposal_options
  for each row execute function public.verrou_proposal_options();

-- === messages : un message envoyé ne se réécrit pas, seul l'accusé de lecture change ===
create or replace function public.verrou_messages()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if public.appelant_de_confiance() then
    return new;
  end if;
  if not public.seules_colonnes_modifiees(to_jsonb(old), to_jsonb(new), array['read_at']) then
    raise exception 'Modification refusée : un message envoyé ne se modifie pas.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists verrou_messages on public.messages;
create trigger verrou_messages
  before update on public.messages
  for each row execute function public.verrou_messages();

-- === client_profiles : le client ne change que ses préférences (demande de formule) ===
create or replace function public.verrou_client_profiles()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if public.appelant_de_confiance() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.subscription_id is not null or new.loyalty_points <> 0 then
      raise exception 'Création refusée : la formule et les points sont attribués par le Gérant.' using errcode = '42501';
    end if;
    return new;
  end if;
  if not public.seules_colonnes_modifiees(to_jsonb(old), to_jsonb(new), array['preferences']) then
    raise exception 'Modification refusée : la formule est activée par le Gérant.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists verrou_client_profiles on public.client_profiles;
create trigger verrou_client_profiles
  before insert or update on public.client_profiles
  for each row execute function public.verrou_client_profiles();

-- === partners : un partenaire ne met à jour que ses coordonnées ===
create or replace function public.verrou_partners()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if public.appelant_de_confiance() then
    return new;
  end if;
  if not public.seules_colonnes_modifiees(
    to_jsonb(old), to_jsonb(new),
    array['contact_name', 'email', 'phone', 'address', 'website']
  ) then
    raise exception 'Modification refusée : statut, commission et notes sont fixés par le Gérant.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists verrou_partners on public.partners;
create trigger verrou_partners
  before update on public.partners
  for each row execute function public.verrou_partners();
