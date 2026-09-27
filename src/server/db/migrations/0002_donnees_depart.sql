-- Données de départ de F&T : les tâches réglables de l'assistant (table
-- `regle`) et la fiche offre F&T validée par le Gérant.
--
-- Toutes les tâches démarrent au niveau « Propose » : rien ne part sans le clic
-- du Gérant (cahier des charges v2 et règles du chantier gestion locative).
-- L'autonomie se mérite tâche par tâche, avec les seuils du cahier d'origine
-- (95 % de réponses validées sans correction sur les 50 derniers cas) ; la
-- colonne `condition` garde la condition de passage prévue par le cahier.

insert into public.regle (domaine, tache, condition, action_autorisee, niveau_autonomie) values
('communication', 'reponse_factuelle', '95 % de réponses validées sans correction sur les 50 derniers cas', 'Répondre au voyageur sur wifi, accès, équipements', 'propose'),
('communication', 'envoi_infos_arrivee', '30 envois sans correction', 'Envoyer les informations d''arrivée au voyageur', 'propose'),
('communication', 'depart_tardif_dans_les_regles', '20 cas sans correction', 'Confirmer un départ tardif conforme aux règles du logement', 'propose'),
('finance', 'geste_commercial_remboursement', 'Ne change pas', 'Proposer un geste commercial ou un remboursement', 'propose'),
('finance', 'estimation_revenus', 'Ne change pas', 'Proposer une estimation de revenus au propriétaire', 'propose'),
('reputation', 'reponse_avis_negatif', 'Ne change pas', 'Proposer une réponse à un avis négatif', 'propose'),
('exploitation', 'creation_incident', 'Réversible : peut passer à « Agit seul » sur décision du Gérant', 'Créer un incident (panne, dégât)', 'propose'),
('communication', 'reponse_offre_prospect', 'Réponse strictement tirée de la fiche offre F&T ; toute question hors fiche est transmise au gérant, jamais inventée', 'Répondre à un prospect propriétaire sur l''offre F&T (services, tarifs, secteur, engagement)', 'propose'),
('communication', 'relance_prospect_48h', 'Un seul envoi, texte fixe, s''arrête dès que le prospect répond', 'Envoyer une relance de courtoisie à un prospect propriétaire sans réponse depuis 48h', 'propose');

-- Fiche offre F&T : rédigée avec le Gérant le 2026-09-17, publication autorisée
-- le 2026-09-25. Version 1 ; chaque modification depuis l'espace du Gérant crée
-- une nouvelle version, l'historique est conservé.
insert into public.fiche_connaissance (logement_id, section, contenu, version, auteur) values
(null, 'offre_ft', 'Secteur couvert : Grand Est (extension à toute la France prévue, calendrier non fixé).
Services inclus : création et optimisation de l''annonce (Airbnb, Booking), fixation et ajustement des prix, communication avec les voyageurs 24h/24, coordination du ménage entre chaque séjour, gestion des arrivées et départs, suivi de la maintenance, relevé mensuel des revenus et dépenses.
Options : photographie professionnelle du bien, home staging avant mise en location, gestion de la taxe de séjour — sur devis, à confirmer au cas par cas.
Mode de rémunération : commission de 20 % sur les revenus locatifs.
Types de biens acceptés : appartements et maisons meublés, éligibles à la location courte durée dans leur commune, sans surface minimale imposée.
Durée d''engagement : sans engagement, résiliable à tout moment avec un préavis d''un mois.
Déroulé d''une mise en gestion : 1) visite du bien et estimation des revenus potentiels, 2) signature du mandat de gestion, 3) création de l''annonce et des fiches internes (accès, équipements, règles), 4) mise en ligne et première réservation, 5) suivi mensuel avec relevé transmis au propriétaire.
Question fréquente — dégât causé par un voyageur : couvert par la caution demandée au voyageur, déclaré et suivi via le journal d''incidents.
Question fréquente — récupérer son logement pour ses vacances : possible sur demande avec un délai de prévenance, à bloquer dans le calendrier.
Question fréquente — comment sont fixés les prix : ajustés selon la saison, la demande et les événements locaux.
Ce que F&T ne fait pas : ne fixe pas de prix sans plafond validé par le propriétaire, ne manipule jamais de données bancaires (paiement via un prestataire de paiement sécurisé), n''intervient pas sur le juridique ou le fiscal (orientation vers un professionnel).', 1, 'gerant');
