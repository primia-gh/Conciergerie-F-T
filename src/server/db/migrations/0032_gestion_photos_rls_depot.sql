-- Écrite à la main (comme 0016, 0028 et 0030).

-- Photos : Gérant seul. La page du prestataire et le livret du voyageur passent
-- par la clé de service côté serveur, après leur propre contrôle (jeton, logement actif).
alter table public.photo_gestion enable row level security;
create policy "photo_gestion_admin_all" on public.photo_gestion for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

-- Exactement un rattachement par photo : logement, incident ou ménage.
alter table public.photo_gestion
  add constraint photo_gestion_un_rattachement
  check (num_nonnulls(logement_id, incident_id, menage_id) = 1);

-- Incident signalé pendant une mission : si la mission est supprimée, l'incident reste.
alter table public.incident
  add constraint incident_menage_id_menage_id_fk
  foreign key (menage_id) references public.menage(id) on delete set null;

-- Dépôt privé des photos. Aucune règle d'accès sur storage.objects : sans règle,
-- seul le serveur (clé de service) peut y lire et y écrire ; les images ne
-- s'affichent que par des adresses signées, valables une heure.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gestion', 'gestion', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
