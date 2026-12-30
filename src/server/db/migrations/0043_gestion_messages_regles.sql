-- Écrite à la main (comme 0034) : modèles de messages et messages envoyés, Gérant seul.
alter table public.modele_message enable row level security;
create policy "modele_message_admin_all" on public.modele_message for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

alter table public.message_envoye enable row level security;
create policy "message_envoye_admin_all" on public.message_envoye for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

-- Bornes vérifiées par la base elle-même, en plus du site.
alter table public.modele_message add constraint modele_message_declencheur check (declencheur in ('reservation', 'arrivee', 'depart', 'aucun'));
alter table public.modele_message add constraint modele_message_heure check (heure between 0 and 23);
alter table public.modele_message add constraint modele_message_decalage check (decalage_jours between -60 and 60);
alter table public.modele_message add constraint modele_message_longueurs check (char_length(nom) between 1 and 80 and char_length(contenu) <= 4000);

-- Les cinq messages que le Gérant envoie aujourd'hui, avec leur moment d'envoi
-- (repris de sa description de septembre). Créés VIDES : c'est lui qui écrit
-- le texte dans le site. Un modèle vide n'est jamais proposé.
insert into public.modele_message (nom, declencheur, decalage_jours, heure, ordre)
select v.nom, v.declencheur, v.decalage, v.heure, v.ordre
from (values
  ('Bienvenue', 'reservation', 0, 9, 1),
  ('Instructions d''arrivée', 'arrivee', -1, 19, 2),
  ('Pénalité', 'arrivee', 0, 16, 3),
  ('Départ', 'depart', 0, 8, 4),
  ('Remerciement et avis', 'depart', 0, 10, 5)
) as v(nom, declencheur, decalage, heure, ordre)
where not exists (select 1 from public.modele_message);
