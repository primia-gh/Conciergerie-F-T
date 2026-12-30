-- Écrite à la main (comme 0034). Bornes des réponses du voyageur et du suivi de
-- la caution, vérifiées par la base elle-même en plus du site. La table
-- `reservation` a déjà ses règles d'accès (Gérant seul) : la page de séjour passe
-- par la clé de service côté serveur, après contrôle de la clé du lien.
alter table public.reservation add constraint reservation_caution_statut check (caution_statut is null or caution_statut in ('demandee', 'recue', 'rendue', 'retenue'));
alter table public.reservation add constraint reservation_arrivee_prevue check (arrivee_prevue is null or arrivee_prevue ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
alter table public.reservation add constraint reservation_personnes_annoncees check (personnes_annoncees is null or personnes_annoncees between 1 and 50);
alter table public.reservation add constraint reservation_message_voyageur check (message_voyageur is null or char_length(message_voyageur) <= 600);
