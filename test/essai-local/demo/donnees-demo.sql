-- Jeu de données FICTIF de la démonstration (/demo). À jouer sur la base temporaire
-- du banc d'essai, JAMAIS sur une vraie base : il vide toute la gestion.
-- Les dates sont relatives à aujourd'hui (heure de Paris) : le jeu se rejoue tel quel.
truncate tache_recurrente, message_envoye, modele_message, document_facturation, compteur_facturation, photo_gestion, avis, stock_article, incident, menage, reservation, calendrier_source, logement, prestataire, bien_prospect, proprietaire restart identity cascade;
update parametre_facturation set raison_sociale = null, adresse = null, siret = null, regime_tva = null where id = 1;
update regle set niveau_autonomie = 'propose';

insert into proprietaire (id, nom, ville, statut, taux_commission) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'Camille Roussel', 'Grand Est', 'client', 20),
  ('aaaaaaaa-0000-4000-8000-000000000002', 'Julien Marchal', 'Grand Est', 'client', 20),
  ('aaaaaaaa-0000-4000-8000-000000000003', 'Vous (logement personnel)', null, 'client', 0);
insert into prestataire (id, nom, metier, telephone, zone, mode_tarif, tarif, actif, jeton) values
  ('bbbbbbbb-0000-4000-8000-000000000001', 'Sophie Lambert', 'Ménage', '06 00 00 00 01', 'Secteur nord', 'forfait', 45, true, repeat('a', 64)),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'Karim Benali', 'Ménage', '06 00 00 00 02', 'Secteur sud', 'horaire', 20, true, repeat('b', 64)),
  ('bbbbbbbb-0000-4000-8000-000000000003', 'Atelier Dupré', 'Plomberie', '06 00 00 00 03', null, 'forfait', null, true, repeat('c', 64));
insert into logement (id, proprietaire_id, nom, adresse, capacite, statut, heure_arrivee, heure_depart, duree_menage_minutes, prestataire_menage_id, prestataire_remplacant_id, prix_nuit_base, prix_nuit_haute_saison, frais_menage, caution, sejour_minimum, annonce_airbnb_url, annonce_booking_url, jeton_calendrier, checklist_menage, photos_menage_min) values
  ('cccccccc-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'Studio des Tanneurs', '12 rue Exemple, 68000 Ville', 2, 'inactif', '16:00', '10:00', 60, 'bbbbbbbb-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002', 72, 95, 35, 200, 2, 'https://www.airbnb.fr/rooms/1', 'https://www.booking.com/hotel/fr/exemple.html', repeat('d', 64), E'Draps changés\nPoubelles sorties\nFenêtres fermées', 1),
  ('cccccccc-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000002', 'Maison du Verger', '4 chemin Exemple, 67000 Ville', 6, 'inactif', '17:00', '11:00', 150, 'bbbbbbbb-0000-4000-8000-000000000002', 'bbbbbbbb-0000-4000-8000-000000000001', 140, 190, 70, 500, 3, 'https://www.airbnb.fr/rooms/2', null, null, E'Draps changés\nCheminée vidée\nPoubelles sorties\nTerrasse rangée', 2),
  ('cccccccc-0000-4000-8000-000000000003', 'aaaaaaaa-0000-4000-8000-000000000003', 'Appartement de la Gare', '30 avenue Exemple, 57000 Ville', 4, 'inactif', '15:00', '10:00', 90, 'bbbbbbbb-0000-4000-8000-000000000001', null, 88, 110, 45, 300, 1, null, 'https://www.booking.com/hotel/fr/exemple2.html', null, null, 0);
insert into calendrier_source (logement_id, plateforme, url, derniere_synchronisation) values
  ('cccccccc-0000-4000-8000-000000000001', 'airbnb', 'https://www.airbnb.fr/calendar/ical/1.ics?s=exemple', now() - interval '12 minutes'),
  ('cccccccc-0000-4000-8000-000000000001', 'booking', 'https://admin.booking.com/hotel/hoteladmin/ical.html?t=exemple', now() - interval '12 minutes'),
  ('cccccccc-0000-4000-8000-000000000002', 'airbnb', 'https://www.airbnb.fr/calendar/ical/2.ics?s=exemple', now() - interval '12 minutes'),
  ('cccccccc-0000-4000-8000-000000000003', 'booking', 'https://admin.booking.com/hotel/hoteladmin/ical.html?t=exemple3', now() - interval '12 minutes');

do $$
declare
  d date := (now() at time zone 'Europe/Paris')::date;                 -- aujourd'hui
  p date := (date_trunc('month', d) - interval '1 month')::date;       -- premier jour du mois dernier
  L1 uuid := 'cccccccc-0000-4000-8000-000000000001';
  L2 uuid := 'cccccccc-0000-4000-8000-000000000002';
  L3 uuid := 'cccccccc-0000-4000-8000-000000000003';
  SOPHIE uuid := 'bbbbbbbb-0000-4000-8000-000000000001';
  KARIM uuid := 'bbbbbbbb-0000-4000-8000-000000000002';
begin
  -- Mois dernier : pour la facturation (un séjour sans montant montre le blocage).
  insert into reservation (logement_id, canal, identifiant_externe, type, statut, date_arrivee, date_depart, nom_voyageur, nombre_personnes, montant, created_at) values
    (L1, 'airbnb', 'p1', 'reservation', 'confirmee', p + 2, p + 7, 'Léa M.', 2, 360, p),
    (L1, 'booking', 'p2', 'reservation', 'confirmee', p + 11, p + 15, null, null, 288, p),
    (L1, 'airbnb', 'p3', 'reservation', 'confirmee', p + 19, p + 26, 'Thomas B.', 2, 504, p),
    (L2, 'airbnb', 'p4', 'reservation', 'confirmee', p + 5, p + 12, 'Famille Petit', 5, 980, p),
    (L2, 'direct', null, 'reservation', 'confirmee', p + 20, p + 23, 'Inès D.', 4, 420, p),
    (L3, 'booking', 'p5', 'reservation', 'confirmee', p + 8, p + 13, null, null, 440, p),
    (L3, 'booking', 'p6', 'reservation', 'confirmee', p + 22, p + 27, null, null, null, p);
  -- Autour d'aujourd'hui : départ et arrivée le même jour, nuit isolée, dates fermées.
  insert into reservation (logement_id, canal, identifiant_externe, type, statut, date_arrivee, date_depart, nom_voyageur, nombre_personnes, montant, caution_statut, arrivee_prevue, personnes_annoncees, message_voyageur, precheckin_le, created_at) values
    (L1, 'airbnb', 'c1', 'reservation', 'confirmee', d - 11, d - 4, 'Manon G.', 2, 665, 'rendue', null, null, null, null, now() - interval '30 days'),
    (L1, 'airbnb', 'c2', 'reservation', 'confirmee', d - 3, d, 'Paul V.', 2, null, 'recue', null, null, null, null, now() - interval '20 days'),
    (L1, 'booking', 'c3', 'reservation', 'confirmee', d, d + 4, 'Chloé B.', null, null, 'recue', '17:30', 2, 'Nous arrivons en train, vers 17 h 30.', now() - interval '1 day', now() - interval '12 days'),
    (L1, 'direct', null, 'reservation', 'confirmee', d + 5, d + 7, 'Élise R.', 2, 190, 'demandee', null, null, null, null, now()),
    (L2, 'direct', null, 'blocage', 'confirmee', d - 16, d - 12, null, null, null, null, null, null, null, null, now() - interval '40 days'),
    (L2, 'airbnb', 'c4', 'reservation', 'confirmee', d - 7, d + 1, 'Famille Colin', 6, 1520, 'recue', null, null, null, null, now() - interval '35 days'),
    (L2, 'direct', null, 'reservation', 'confirmee', d + 1, d + 5, 'Sarah K.', 4, 760, 'demandee', '18:00', 4, null, now() - interval '2 hours', now() - interval '15 days'),
    (L3, 'booking', 'c5', 'reservation', 'confirmee', d - 4, d + 3, null, null, null, null, null, null, null, null, now() - interval '25 days'),
    (L3, 'direct', null, 'reservation', 'confirmee', d + 6, d + 10, 'Nadia F.', 2, 380, null, null, null, null, null, now());
  update reservation r set source_id = s.id from calendrier_source s where s.logement_id = r.logement_id and s.plateforme = r.canal;

  -- Missions passées : terminées, payées pour le mois dernier, notées ; la check-list cochée quand le logement en a une.
  insert into menage (logement_id, reservation_id, prestataire_id, date, type, statut, montant, termine_le, paye_le, note_qualite, anomalies_detectees, checklist)
  select r.logement_id, r.id, l.prestataire_menage_id, r.date_depart, 'menage', 'termine',
         case when l.prestataire_menage_id = KARIM then 50 else 45 end,
         r.date_depart + time '13:00',
         case when r.date_depart < date_trunc('month', d) then r.date_depart + interval '10 days' end,
         case when r.date_depart < d - 2 then 4 + (extract(day from r.date_depart)::int % 2) end,
         case when r.identifiant_externe = 'c1' then 'Ampoule grillée dans l''entrée' end,
         coalesce((select jsonb_agg(jsonb_build_object('point', x, 'fait', true)) from unnest(string_to_array(l.checklist_menage, E'\n')) as x), '[]'::jsonb)
  from reservation r join logement l on l.id = r.logement_id
  where r.type = 'reservation' and r.date_depart < d;
  -- Missions à venir : celle d'aujourd'hui est confirmée ; celle de demain ne l'est pas (alerte et remplaçant) ; la dernière est à attribuer.
  insert into menage (logement_id, reservation_id, prestataire_id, date, type, statut, montant, confirme_le, note)
  select r.logement_id, r.id, l.prestataire_menage_id, r.date_depart, 'menage',
         case when r.date_depart = d then 'confirme' else 'planifie' end,
         case when l.prestataire_menage_id = KARIM then 50 else 45 end,
         case when r.date_depart = d then now() - interval '1 day' end,
         case when r.identifiant_externe = 'c2' then 'Changer les draps du canapé-lit' end
  from reservation r join logement l on l.id = r.logement_id
  where r.type = 'reservation' and r.date_depart >= d;
  update menage set prestataire_id = null, montant = null where date = d + 10;
  insert into menage (logement_id, prestataire_id, date, type, statut, note) values (L2, 'bbbbbbbb-0000-4000-8000-000000000003', d + 2, 'intervention', 'planifie', 'Le chauffe-eau ne démarre plus : plus d''eau chaude depuis ce matin.');

  insert into incident (logement_id, type, gravite, statut, description, cout_estime, cout_reel, declare_par, created_at, resolu_le) values
    (L2, 'panne', 'haute', 'ouvert', 'Le chauffe-eau ne démarre plus : plus d''eau chaude depuis ce matin.', 180, null, 'gerant', now() - interval '5 hours', null),
    (L1, 'autre', null, 'ouvert', 'Ampoule grillée dans l''entrée', null, null, 'prestataire:' || SOPHIE, (d - 4) + time '13:00', null),
    (L3, 'manque', 'faible', 'en_cours', 'Il manque deux serviettes de bain.', null, null, 'gerant', now() - interval '2 days', null),
    (L1, 'degat', 'moyenne', 'resolu', 'Lampe de chevet cassée, remplacée.', 30, 35, 'gerant', (d - 22) + time '10:00', (d - 20) + time '16:00');
  insert into avis (logement_id, source, note, note_proprete, commentaire, date_avis) values
    (L1, 'airbnb', 5, 5, 'Studio impeccable et très bien situé. Arrivée simple.', d - 3),
    (L2, 'airbnb', 4.5, 4.5, 'Belle maison, tout était prêt à notre arrivée.', d - 18),
    (L3, 'booking', 4, 4, null, d - 16),
    (L1, 'booking', 4.5, 5, 'Très propre, réponses rapides.', p + 16);
end $$;

insert into stock_article (logement_id, nom, categorie, quantite, seuil_alerte) values
  (null, 'Draps 2 personnes', 'linge', 14, 6), (null, 'Serviettes de bain', 'linge', 5, 8), (null, 'Housses de couette', 'linge', 9, 4),
  (null, 'Savon liquide', 'accueil', 11, 4), (null, 'Capsules de café', 'accueil', 3, 10), (null, 'Produit multi-usages', 'entretien', 6, 2),
  ('cccccccc-0000-4000-8000-000000000002', 'Bûches pour la cheminée', 'autre', 2, 3);

-- Modèles de messages : les cinq du site, dont trois avec un texte d'EXEMPLE écrit pour la démonstration.
insert into modele_message (nom, declencheur, decalage_jours, heure, ordre, contenu) values
  ('Bienvenue', 'reservation', 0, 9, 1, E'Bonjour {prenom_voyageur},\n\nMerci pour votre réservation au {nom_logement}, du {checkin} au {checkout} ({nb_nuits} nuits).\nVoici votre page de séjour : {lien_sejour}\nVous pouvez déjà nous y indiquer votre heure d''arrivée.\n\nÀ bientôt,\nConciergerie F&T'),
  ('Instructions d''arrivée', 'arrivee', -1, 19, 2, E'Bonjour {prenom_voyageur},\n\nVotre séjour au {nom_logement} commence demain, à partir de {heure_checkin}.\nL''adresse et le livret d''accueil sont sur votre page de séjour : {lien_sejour}\n\nBon voyage,\nConciergerie F&T'),
  ('Pénalité', 'arrivee', 0, 16, 3, ''),
  ('Départ', 'depart', 0, 8, 4, E'Bonjour {prenom_voyageur},\n\nNous espérons que votre séjour s''est bien passé. Le départ se fait avant {heure_checkout}.\nMerci de fermer les fenêtres et de laisser les clés à l''intérieur.\n\nBonne route,\nConciergerie F&T'),
  ('Remerciement et avis', 'depart', 0, 10, 5, '');

-- Tâches récurrentes : trois exemples, avec la mission que le site aurait créée pour les deux premières.
insert into tache_recurrente (id, logement_id, prestataire_id, nom, intervalle, unite, prochaine_date, montant, consignes, actif) values
  ('dddddddd-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000003', 'Inspection du logement', 3, 'mois', (now() at time zone 'Europe/Paris')::date + 12 + interval '3 months', 60, 'Vérifier les détecteurs de fumée, les joints et les ampoules.', true),
  ('dddddddd-0000-4000-8000-000000000002', 'cccccccc-0000-4000-8000-000000000002', null, 'Ramonage de la cheminée', 12, 'mois', (now() at time zone 'Europe/Paris')::date + 20 + interval '12 months', null, null, true),
  ('dddddddd-0000-4000-8000-000000000003', 'cccccccc-0000-4000-8000-000000000003', 'bbbbbbbb-0000-4000-8000-000000000001', 'Grand ménage de printemps', 6, 'mois', (now() at time zone 'Europe/Paris')::date + 75, 90, null, false);
insert into menage (logement_id, prestataire_id, date, type, statut, montant, note, tache_recurrente_id) values
  ('cccccccc-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000003', (now() at time zone 'Europe/Paris')::date + 12, 'intervention', 'planifie', 60, 'Inspection du logement : Vérifier les détecteurs de fumée, les joints et les ampoules.', 'dddddddd-0000-4000-8000-000000000001'),
  ('cccccccc-0000-4000-8000-000000000002', null, (now() at time zone 'Europe/Paris')::date + 20, 'intervention', 'planifie', null, 'Ramonage de la cheminée', 'dddddddd-0000-4000-8000-000000000002');

select 'séjours' as quoi, count(*) from reservation union all select 'missions', count(*) from menage union all select 'modèles', count(*) from modele_message;
