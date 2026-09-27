# Plan du chantier « gestion locative F&T »

Objectif : reprendre tout le fonctionnement de GuestLucky, en version améliorée, dans le site existant, pour F&T seulement. Durée indicative : 3 à 4 mois et demi à plein temps, à revoir après le lot G2. Le site a déjà une partie du socle : chaque lot dit ce qu'il réutilise.

Airbnb, Booking et les paiements en ligne sont branchés plus tard (dernière section). En attendant, les paiements se notent à la main et les réservations se saisissent ou s'importent par lien iCal.

**Comment utiliser ce plan**

- Un lot à la fois, dans l'ordre. Pour chaque lot : plan présenté au Gérant, accord, construction, tests, vérifications guidées, sauvegarde, case cochée (règles : `regles-gestion-locative.md`).
- Le détail de chaque module est dans `cahier-des-charges-gestion.md` (sections citées entre parenthèses) ; les libellés et statuts exacts de GuestLucky sont dans `referentiel-guestlucky.md`.
- Un onglet ou un bouton dont le module arrive à un lot suivant affiche « Bientôt » et se complète à ce lot.
- Une case se coche quand le Gérant a validé la tâche. Un lot est fini quand toutes ses vérifications de fin passent.

## Lot G1 — Préparer (2 à 3 jours)

- [ ] G1.1 État des lieux sans rien modifier (premier message) : ce qui existe et servira au chantier, ce qui contredit ce dossier, les décisions à prendre.
- [ ] G1.2 Branche de travail `gestion-locative` créée ; règle de fusion dans `master` rappelée.
- [ ] G1.3 Paragraphe « Chantier en cours » ajouté à `CLAUDE.md` (texte à la fin des règles), pour qu'une nouvelle conversation retrouve le chantier.
- [ ] G1.4 Décisions de départ, présentées une par une puis notées dans `DECISIONS.md` (section « Décisions à prendre » des règles) : base de travail, migration `0027` en production, accès des personnes autres que le Gérant, données bancaires, décisions de l'assistant que ce chantier rouvre, adresses des écrans, tâches fréquentes. Régulariser dans `DECISIONS.md` l'usage de la clé de service par le formulaire d'estimation et le chat public.
- [ ] G1.5 Base de travail en place (base de dev si elle est active, ou base locale) : toutes les migrations du dépôt appliquées, comptes de test, `.env.local` pointé dessus, jamais sur la production.

**Fini quand** : le site tourne en local sur la base de travail, avec les comptes de test ; `npm test` passe ; les décisions de départ sont notées ; le site en ligne n'a pas changé (sauf la migration `0027`, si le Gérant l'a décidé).

## Lot G2 — Fondations (1 à 2 semaines)

- [ ] G2.1 Schéma des 36 objets (section « Modèle de données »), en complétant les tables existantes et en créant les autres, noms en français ; présenté d'abord au Gérant en langage simple ; migrations additives, à partir de `0028`.
- [ ] G2.2 Règles d'accès : RLS sur chaque nouvelle table, `test/securite/rls-audit.sql` complété ; accès par lien (ou par compte) selon la décision de G1.4, avec un test par action et chaque usage de la clé de service documenté dans `DECISIONS.md`.
- [ ] G2.3 Données fictives pour la base de travail, dans un script à part (jamais une migration numérotée) : 8 logements, 2 propriétaires, 5 membres d'équipe, 40 réservations sur 3 mois, quelques missions, incidents et messages.
- [ ] G2.4 Menu du Gérant : groupes de la gestion (10 groupes, 27 entrées) ajoutés au menu existant, pages « Bientôt » ; menus client, concierge et partenaire inchangés (tests).
- [ ] G2.5 Paramètres : profil (nom affiché, logo, adresse d'envoi des e-mails, ton), notifications (9 événements et leurs canaux), textes modifiables ; notifications du Gérant (la cloche du cadre commun est partagée avec Premium : à signaler).
- [ ] G2.6 Journal : chaque écriture sensible de la gestion écrit dans `action` (`activite = 'ft'`), sans donnée personnelle.
- [ ] G2.7 Une page d'accueil protégée pour l'équipe, le propriétaire et le voyageur (lien de séjour), selon la décision de G1.4.

**Fini quand** : les données fictives s'affichent ; chaque accès de test ne voit que ce qui le concerne ; les audits SQL sont « OK » ; les tests de Premium passent toujours.

## Lot G3 — Logements, comptes et site propriétaires (2 à 3 semaines)

- [ ] G3.1 Logements : liste en cartes ou en tableau ; fiche en onglets (Général, Synchronisation, Ménage et check-list, Accès et serrure, Livret d'accueil, Bons plans et idées de visite, Stock affilié) ; création, duplication, archivage ; indicateur de fiche complète (section « Back-office › Logements »). Réutilise `/admin/fiches/ft/logements/[id]` et l'activation pour l'assistant.
- [ ] G3.2 Onglet Synchronisation : lien iCal entrant et sortant ; emplacement de la prise canaux (vide).
- [ ] G3.3 Éditeur du livret d'accueil : blocs (titre, icône, contenu, visible avant l'accès ou non), couleurs choisies dans le thème F&T, photos, instructions d'arrivée et de départ ; règles d'ouverture (jours avant l'arrivée, heure, caution reçue) et de fermeture après le départ. Part des sections du logement : une seule saisie pour le livret et l'assistant ; aucun code d'accès en clair. Le livret complet s'affiche en aperçu pour le Gérant ; les voyageurs le verront par leur lien de séjour (G6), pas par `/guide/[id]`.
- [ ] G3.4 Propriétaires : fiche (coordonnées, IBAN selon la décision de G1.4, logements, taux de commission propre, forfait consommables, documents dont le mandat de gestion avec sa date d'échéance) et accès à l'espace propriétaire. Complète `proprietaire`, `/admin/ft/[id]` et `/proprietaire/[id]`.
- [ ] G3.5 Prospects : libellés du cahier (Nouveau, Contacté, À rappeler, Sans suite, Converti) affichés sur les statuts de la base, sans les renommer ; conversion en propriétaire en un clic. Complète `/admin/ft`, alimenté par le formulaire d'estimation.
- [ ] G3.6 Équipe : membres, métiers, logements et magasins accessibles, visibilité du calendrier, coordonnées du voyageur visibles ou non, statut de travail, disponibilités. Part de la table `prestataire`.
- [ ] G3.7 Import par fichier (logements, membres) avec modèle à télécharger et rapport d'erreurs. Un fichier CSV évite une dépendance : à proposer.
- [ ] G3.8 Site public, partie propriétaires : compléter `/proprietaires` (offre, estimation et rappel sous 24 h existent déjà) avec la prise de rendez-vous, à propos, FAQ, contact ; pages légales avec les informations du Gérant, sans rien inventer (section « Site public et espaces externes »). Les pages légales et l'accueil F&T (étape 3b de `CLAUDE.md`) sont communs avec d'autres chantiers : vérifier ce qui existe et le signaler.

**Fini quand** : on crée un propriétaire, puis un logement complet à son nom ; le livret s'affiche en aperçu ; un membre de l'équipe ne voit que ses logements ; le formulaire du site crée un prospect visible dans la gestion.

## Lot G4 — Réservations et site voyageurs (2 à 3 semaines)

- [ ] G4.1 Réservations : liste filtrable (canal, paiement, logement, période) ; création manuelle ; fiche séjour unique en 6 onglets (Résumé, Voyageur, Financier, Séjour, Services, Communication) ; tags ; statuts (section « Back-office › Séjours »). Complète la table `reservation`.
- [ ] G4.2 Import iCal périodique (flux de test dans la base de travail), séjours sans prix signalés, export iCal par logement (adresse publique à jeton, dates seulement) ; tâche fréquente selon la décision de G1.4.
- [ ] G4.3 Calendrier multi-logements sur 1, 3 ou 6 mois : couleurs par canal, blocages, restrictions d'arrivée ou de départ, ordre des logements, fenêtre « Gérer les dates ».
- [ ] G4.4 Tarifs : grille, prix de base par saison, règles dynamiques des 8 types avec prix plancher et plafond, simulation sur 12 mois ; la publication passera par la prise canaux (vide pour l'instant).
- [ ] G4.5 Cautions et paiements notés à la main : états Demandée, Reçue, Rendue, Retenue ; montant, motif, auteur et date. Les états Stripe (Valide, Expirée, Débitée) viendront avec la prise paiement.
- [ ] G4.6 Fiches voyageurs : coordonnées, langue, historique des séjours, consentements, export et suppression RGPD.
- [ ] G4.7 Site public, partie voyageurs : catalogue des logements avec recherche par dates, fiche logement, demande de réservation sans paiement en ligne, qui arrive dans la gestion pour validation. Pages coupées par une variable sur le site en ligne jusqu'à l'accord du Gérant.

**Fini quand** : une réservation saisie apparaît dans la liste, le calendrier et la fiche du voyageur ; un calendrier iCal de test s'importe ; la simulation de prix affiche 12 mois ; une demande faite sur le site arrive dans la gestion.

## Lot G5 — Terrain (2 à 3 semaines)

- [ ] G5.1 Missions : création automatique à chaque départ (une seule par réservation), missions récurrentes et manuelles ; types Ménage, Intervention, Autre ; statuts et validation ; planning mois, semaine et jour en glisser-déposer ; ménages et incidents affichés sur le calendrier des séjours. Part de la table `menage`.
- [ ] G5.2 App équipe installable sur téléphone : mes missions, détail (accès, check-list, photos exigées), validation, signalement d'incident et de manque de stock. Son propre manifeste et un service worker limité à son adresse, sans toucher au manifeste du site. Photos compressées, dans un nouvel espace de stockage privé (jamais `request-attachments`), vérifiées en version de production.
- [ ] G5.3 Mode hors ligne de l'app équipe : actions gardées sur le téléphone et envoyées au retour du réseau (sur iPhone, à la réouverture de l'app).
- [ ] G5.4 Incidents : types, priorités, statuts en 4 étapes (Ouvert, En cours, Résolu, Fermé), affectation, coût refacturable au propriétaire. Complète la table `incident`.
- [ ] G5.5 Stock : articles, catégories, magasins, transferts, entrées et sorties ; seuil « stock bas » ; sorties automatiques après un ménage ; liste de courses.
- [ ] G5.6 Avis ménage : note en 5 niveaux et commentaire ; moyenne par logement et par prestataire.
- [ ] G5.7 Marge réelle du ménage entre un départ et une arrivée le même jour.

**Fini quand** : une réservation crée seule sa mission de ménage ; un membre de test la valide depuis son téléphone avec photos, même sans réseau ; un incident signalé apparaît dans la gestion et sur le calendrier.

## Lot G6 — Voyageurs (2 à 3 semaines)

- [ ] G6.1 Espace voyageur (un lien par séjour) : accueil, compte à rebours avant l'ouverture, livret verrouillé jusqu'à la caution (montant toujours affiché), informations fermées après le départ, carte ; français et anglais d'abord, structure prête pour les autres langues. Le livret complet passe par ce lien de séjour ; le sort de `/guide/[id]` (redirection, version réduite ou retrait) se décide avec le Gérant. Codes d'accès : `secret_logement` chiffré, envoi seulement dans les conditions des règles non négociables.
- [ ] G6.2 Pré-check-in : formulaire (champs proposés au Gérant et validés avant de construire).
- [ ] G6.3 Services : catalogue par logement, commande depuis l'espace voyageur, validation manuelle, paiement noté à la main.
- [ ] G6.4 Réclamations (13 motifs repris de GuestLucky) et avis sur le ménage côté voyageur.
- [ ] G6.5 Messagerie : conversations liées au séjour, modèles avec variables, testée avec de fausses conversations ; reliée à la boîte de réception existante (une seule boîte) ; e-mails sans simulation tant que Resend n'est pas branché.
- [ ] G6.6 IA voyageurs : réglages global et par logement, mots-clés exclus, délai, suggestions ou envoi automatique, état réel et alerte en cas de panne ; mission du noyau existant, au niveau « Propose » par défaut ; envoi automatique seulement après les seuils du cahier d'origine.
- [ ] G6.7 Automatisations : moteur événement, conditions, actions ; test sur des réservations passées ; journal par réservation ; garde-fou contre les boucles ; brouillon à valider par défaut. Recréer les 5 règles actuelles et 3 des ajouts prévus (rappel du pré-check-in, relance de la caution, alerte ménage non validé) ; les 2 autres ajouts arrivent au lot G7 (section « Automatisations »).
- [ ] G6.8 Assistant IA du gestionnaire : bouton sur chaque page, chaque action proposée à valider avant d'être faite ; prolonge l'assistant existant.

**Fini quand** : un faux voyageur ouvre son lien, voit le compte à rebours, puis le livret une fois la caution notée ; une automatisation de test prépare un message et l'inscrit au journal.

## Lot G7 — Propriétaires et finances (2 à 3 semaines)

- [ ] G7.1 Espace propriétaire : tableau de bord (revenus, occupation), réservations sans coordonnées des voyageurs, relevés, factures, documents, messages. Part de `/proprietaire/[id]`, avec un accès révocable avant d'y afficher des montants.
- [ ] G7.2 Réglages de facturation : profil légal, clients, articles ; taux de commission par défaut, par propriétaire et par logement, avec l'ordre de priorité affiché ; assiette de la commission ; montants déjà TTC.
- [ ] G7.3 Relevés mensuels et facturation automatique : aperçu, brouillon, exclusion de ce qui est déjà facturé ; numérotation sans trou ; avoirs ; envoi des relevés le 1er du mois, après validation du Gérant ou automatiquement s'il l'active.
- [ ] G7.4 Factures émises et reçues dans une seule liste ; PDF ; exports comptables (FEC, CSV, Excel). Le format électronique viendra avec la prise facturation électronique.
- [ ] G7.5 Paie des prestataires : Non facturée, Facturée non payée, Payée.
- [ ] G7.6 Revenus de la conciergerie : commission = assiette réglée en G7.2 × taux (par défaut : versement hôte moins forfait ménage), comptée à la date d'arrivée ; par logement et par propriétaire ; taxe de séjour.
- [ ] G7.7 Mandats : fiches des mandats SEPA (le prélèvement réel viendra avec la prise paiement) ; alerte avant l'échéance d'un mandat de gestion.
- [ ] G7.8 Rapprochement des versements : import du CSV des transactions Airbnb (puis Booking.com), comparaison avec les réservations, corrections au choix.

**Fini quand** : un relevé mensuel se génère pour un propriétaire de test, avec la bonne commission ; le propriétaire de test le voit dans son espace ; un CSV de test se rapproche des réservations.

## Lot G8 — Pilotage et conformité (1 à 2 semaines)

- [ ] G8.1 Tableau de bord du jour, dans celui du Gérant (`/admin/dashboard`) : arrivées, départs, sur place, réservations reçues, alertes cliquables qui mènent à l'action, blocs personnalisables ; la partie Premium reste en place.
- [ ] G8.2 Statistiques : chiffre d'affaires, occupation calculée sur la période d'activité réelle, ADR, RevPAR, séjour moyen, par logement, canal et propriétaire ; exports CSV et PDF.
- [ ] G8.3 Avis clients : saisie ou import manuel en attendant les canaux ; brouillon de réponse préparé par l'assistant.
- [ ] G8.4 Conformité : état des risques par logement (lien Géorisques et rappel à 6 mois), sauvegardes (l'offre gratuite de Supabase n'en fait pas : exports réguliers), export complet des données, journal consultable. Mode gouvernance seulement si le Gérant le décide.
- [ ] G8.5 Serveur MCP pour piloter F&T depuis Claude (optionnel).

**Fini quand** : chaque chiffre du tableau de bord correspond à celui des statistiques ; l'export complet fonctionne ; les rappels de conformité s'affichent.

## Plus tard — branchements et mise en service (sur décision du Gérant)

- [ ] Hébergement : l'offre gratuite de Vercel est réservée à un usage non commercial, et la base de production gratuite ne reste active que grâce à la tâche quotidienne. À revoir avant que F&T remplace GuestLucky au quotidien.
- [ ] Canaux Airbnb et Booking via le partenaire (piste : Beds24) : association de chaque logement à ses identifiants, coefficient de prix par canal, réservations, messages, prix et disponibilités.
- [ ] Paiements Stripe : cautions (empreinte bancaire), services, réservation directe sur le site, prélèvements SEPA.
- [ ] Facturation électronique via une plateforme agréée.
- [ ] WhatsApp Business et serrures connectées (Igloohome, Nuki, TTLock).
- [ ] Passage de GuestLucky à F&T : import des données, 2 à 4 semaines en parallèle, puis arrêt de GuestLucky.
