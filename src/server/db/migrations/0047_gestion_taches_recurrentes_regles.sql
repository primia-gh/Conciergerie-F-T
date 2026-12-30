-- Écrite à la main (comme 0034) : tâches récurrentes, Gérant seul. La tâche
-- quotidienne qui crée les missions passe par la clé de service.
alter table public.tache_recurrente enable row level security;
create policy "tache_recurrente_admin_all" on public.tache_recurrente for all
using (public.current_app_role() = 'admin')
with check (public.current_app_role() = 'admin');

-- Bornes vérifiées par la base elle-même, en plus du site.
alter table public.tache_recurrente add constraint tache_recurrente_unite check (unite in ('jour', 'semaine', 'mois'));
alter table public.tache_recurrente add constraint tache_recurrente_intervalle check (intervalle between 1 and 365);
alter table public.tache_recurrente add constraint tache_recurrente_longueurs check (char_length(nom) between 1 and 100 and (consignes is null or char_length(consignes) <= 600));
alter table public.tache_recurrente add constraint tache_recurrente_montant check (montant is null or montant >= 0);
