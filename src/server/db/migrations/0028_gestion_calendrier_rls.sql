-- Écrite à la main (comme 0016 et 0023) : règles d'accès de la table des liens
-- de calendrier. Le lien iCal d'une annonce donne accès à son calendrier :
-- seul le Gérant le lit et l'écrit. La tâche planifiée de synchronisation passe
-- par la clé de service, qui ne dépend pas de ces règles.
alter table public.calendrier_source enable row level security;
create policy "calendrier_source_admin_all" on public.calendrier_source for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

-- Les réservations déjà présentes (aucune en production à ce jour) gardent
-- leur statut ; les nouvelles sont « confirmee » ou « annulee ».
