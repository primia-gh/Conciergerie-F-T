-- Écrite à la main (comme 0016, 0023 et 0034) : facturation.

-- Règles d'accès : Gérant seul sur les trois tables.
alter table public.parametre_facturation enable row level security;
create policy "parametre_facturation_admin_all" on public.parametre_facturation for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

alter table public.compteur_facturation enable row level security;
create policy "compteur_facturation_admin_all" on public.compteur_facturation for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

alter table public.document_facturation enable row level security;
create policy "document_facturation_admin_all" on public.document_facturation for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

-- Une seule ligne de réglages, et des valeurs bornées.
alter table public.parametre_facturation add constraint parametre_facturation_ligne_unique check (id = 1);
alter table public.parametre_facturation add constraint parametre_facturation_regime check (regime_tva is null or regime_tva in ('franchise', 'assujetti'));
alter table public.parametre_facturation add constraint parametre_facturation_taux check (taux_tva between 0 and 100);
insert into public.parametre_facturation (id) values (1) on conflict (id) do nothing;

-- Un document concerne un propriétaire OU un prestataire, jamais les deux ni aucun.
alter table public.document_facturation add constraint document_facturation_un_tiers check (num_nonnulls(proprietaire_id, prestataire_id) = 1);
alter table public.document_facturation add constraint document_facturation_type check (type in ('releve_proprietaire', 'facture_commission', 'releve_prestataire'));

-- Numérotation sans trou ni doublon : le rang suivant est pris et réservé en une
-- seule opération, même si deux émissions arrivent en même temps. Exécutée avec
-- les droits de l'appelant : seul le Gérant passe les règles d'accès ci-dessus.
create or replace function public.numero_facturation_suivant(p_prefixe text, p_annee integer)
returns integer
language sql
security invoker
set search_path = public
as $$
  insert into public.compteur_facturation (prefixe, annee, dernier)
  values (p_prefixe, p_annee, 1)
  on conflict (prefixe, annee) do update set dernier = public.compteur_facturation.dernier + 1
  returning dernier;
$$;

-- Un document émis ne se modifie plus et ne se supprime pas (comme le journal,
-- migration 0023) : seule la date de paiement peut être posée ou retirée.
create or replace function public.document_facturation_fige()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Un document de facturation émis ne se supprime pas.';
  end if;
  if new.id is distinct from old.id
     or new.type is distinct from old.type
     or new.numero is distinct from old.numero
     or new.periode is distinct from old.periode
     or new.proprietaire_id is distinct from old.proprietaire_id
     or new.prestataire_id is distinct from old.prestataire_id
     or new.contenu is distinct from old.contenu
     or new.total is distinct from old.total
     or new.emis_le is distinct from old.emis_le then
    raise exception 'Un document de facturation émis ne se modifie pas (seule la date de paiement peut changer).';
  end if;
  return new;
end;
$$;

create trigger document_facturation_fige
before update or delete on public.document_facturation
for each row execute function public.document_facturation_fige();
