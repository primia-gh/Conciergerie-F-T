# Structure F&T — cahier des charges

Copie du document Claude « Structure F&T — cahier des charges », au 27/09/2026. Ce qu'il faut construire pour la gestion locative F&T ; les règles techniques sont dans `regles-gestion-locative.md`.

## Décisions et principes

F&T reprend les 59 fonctionnalités de GuestLucky inventoriées dans le [Référentiel fonctionnel GuestLucky](referentiel-guestlucky.md), les améliore, et branche Airbnb et Booking via un partenaire connecté. Les codes M01 à M59 (fonctions annoncées) et N01 à N19 (fonctions vues seulement dans l'app) renvoient à cet inventaire.

| Décision | Conséquence pour la structure |
| --- | --- |
| Reprendre tout le périmètre de GuestLucky, en l'améliorant | Mêmes fonctions, champs et statuts que GuestLucky ; menu réorganisé en 10 groupes où tout est visible (option B, choisie le 26/09/2026) |
| Airbnb et Booking via un partenaire connecté, payant | Une seule « prise canaux » dans F&T, quel que soit le partenaire choisi |
| Paiements, hébergement, IA, WhatsApp et maintenance assumés | Chaque service externe a sa propre prise, remplaçable |
| Premium est un autre produit (conciergerie privée par abonnement), déjà en ligne sur le même site | Ce cahier des charges ne concerne que F&T ; ce qui est construit pour F&T laisse Premium intact |
| Usage pour ta propre conciergerie (confirmé le 24/09/2026) | Les modules liés à la vente d'un logiciel sont mis de côté, activables plus tard |
| Construire tout le système d'abord ; brancher Airbnb, Booking et les paiements plus tard (décidé le 27/09/2026) | Prises prévues mais vides ; paiements et cautions notés à la main ; réservations saisies ou importées par lien iCal ; GuestLucky reste l'outil du quotidien jusqu'au branchement |

Règles de construction :

- **Une seule base de données, plusieurs espaces** : gestionnaire, propriétaire, voyageur, équipe. Une réservation saisie une fois apparaît partout où il le faut.
- **Une prise pour chaque service externe** : comme une prise électrique standard, on la pose maintenant et on branche le fournisseur plus tard. En changer ne demande pas de tout recâbler.
- **Rien de figé dans le code** : textes, modèles de messages et check-lists se modifient depuis les paramètres.
- **Mobile d'abord** pour l'équipe et les voyageurs, sans jamais bloquer le zoom.

## Architecture

F&T compte six espaces reliés à une même base de données, plus une série de prises vers les services externes.

| Espace | Pour qui | À quoi il sert | Reprend | Amélioration proposée |
| --- | --- | --- | --- | --- |
| Site public | Propriétaires, voyageurs | Confier un logement, réserver en direct | M05 | Parcours propriétaire complet ; réservation directe intégrée |
| Back-office | Toi et ton équipe de bureau | Tout piloter | M01 à M56 | Voir la section Back-office |
| Espace propriétaire | Propriétaires | Suivre réservations, revenus, relevés, factures, documents | M41 | Documents signés et messagerie avec la conciergerie, aux couleurs de F&T |
| Espace voyageur | Voyageurs | Pré-check-in, livret, paiements, services, messages | M19 à M22 | Un seul lien par séjour, dans la langue du voyageur |
| App équipe | Ménage, maintenance | Missions, check-lists, photos, incidents, factures | M25 à M29, M57 | Un seul outil au lieu de trois (app, web, WhatsApp), utilisable sans réseau |
| WhatsApp | Équipe, voyageurs, toi | Recevoir et répondre sans ouvrir l'app | M17, M26 | Même historique que dans l'app |
| Prises (connecteurs) | — | Canaux, paiement, WhatsApp, IA, serrures, e-mail | Intégrations du référentiel | Voir la section Connecteurs |

L'app équipe est une application web installable : elle s'ajoute à l'écran d'accueil du téléphone comme une vraie app, sans passer par l'App Store ni Google Play. GuestLucky répartit ce rôle entre une app native, une version web et WhatsApp ; une seule base de code est plus simple à faire évoluer.

## Back-office

Le back-office reprend les entrées de menu de GuestLucky (46 au rôle Manager, 65 avec le compte admin) et ses écrans cachés, rangés en 10 groupes et 27 entrées. Chaque ligne indique les pages GuestLucky reprises ; leurs champs et statuts sont dans le Modèle de données ci-dessous et dans le Référentiel (« Dashboard : modules en détail »). L'assistant IA (Lucky Copilot chez GuestLucky, M13) devient un bouton présent sur chaque page.

| Menu F&T | Contenu | Reprend de GuestLucky | Amélioration |
| --- | --- | --- | --- |
| Aujourd'hui › Tableau de bord | Journée (arrivées, départs, sur place, réservations reçues, cautions), alertes, fil de la journée avec marge réelle du ménage, chiffres du mois, 14 prochains jours, canaux, meilleurs logements ; blocs personnalisables | Tableau de bord (M44, N14) | Chaque alerte mène à l'action (assigner, répondre, relancer) ; mêmes chiffres que les autres pages |
| Séjours › Réservations | Liste filtrable (canal, paiement, logement, période) ; fiche séjour en 6 onglets (Résumé, Voyageur, Financier, Séjour, Services, Communication) avec tags ; création manuelle en 4 onglets | Liste des réservations, Ajouter une réservation, fiche réservation, Booking Engine › Reservations (M04, M05, N12) | Les réservations directes deviennent un filtre « Direct » de la liste, plus une page à part ; déblocage du livret tracé (motif, auteur, date) |
| Séjours › Calendrier | Frise multi-logements sur 1, 3 ou 6 mois, couleurs par canal, blocages et restrictions d'arrivée ou de départ | Calendrier du Channel Manager (M03) | Ménages et incidents sur la même frise |
| Séjours › Cautions | Empreintes bancaires : liste (voyageur, séjour, montant, état Valide, Expirée ou Débitée, compte Stripe du gestionnaire ou du propriétaire), demande de caution, débit depuis le séjour, déblocage manuel avec motif | Cautions (M22) | Caution aussi visible dans la fiche séjour ; relance automatique avant l'arrivée |
| Logements › Logements | Liste (cartes ou tableau) ; fiche en onglets : Général, Synchronisation, Ménage et check-list, Accès et serrure, Livret d'accueil, Bons plans et idées de visite, Stock affilié ; éditeur du livret ; ajout par import depuis les canaux, raccordement à un logement existant ou fichier Excel | Liste des annonces, Connexion channels, Importer les annonces, fiche annonce, livret, Bons plans, Idées de visite, Serrures connectées (M02, M09, M19, M24, M30, N06) | Création manuelle et duplication d'un logement, en plus de l'import ; indicateur de fiche complète ; bons plans et idées de visite réunis |
| Logements › Tarifs | Grille des prix de tous les logements ; prix de base par saison ; règles dynamiques de 8 types (saisonnier, last minute, early bird, durée de séjour, jour de la semaine, événement, boost d'occupation, comble-trou) avec prix plancher et plafond ; simulation sur 12 mois avant publication ; remises, séjours minimum et maximum, suppléments, frais ; coefficient de prix par canal ; prix dynamiques en option | Onglet Channel Manager de la fiche annonce, Paramètres prix, Règles dynamiques, PriceLabs (M06, M07) | Réglage de plusieurs logements à la fois ; historique des changements de prix et de leur origine |
| Terrain › Missions | Liste, planning (mois, semaine, jour, filtres de statut), missions récurrentes ; types Ménage, Intervention, Autre | Liste des missions, Calendrier, Missions récurrentes, Lucky Clean (M25, M26, M27, M28, N05) | Planning en glisser-déposer ; mission créée à chaque départ ; photos obligatoires réglables par logement ; l'équipe travaille dans l'app équipe, avec alertes WhatsApp |
| Terrain › Incidents | Types, priorités, statut, validation, affectation | Incidents (M29) | Coût refacturable au propriétaire en 1 clic |
| Terrain › Stock | Une page à onglets : Articles, Catégories, Magasins, Transferts, Entrées et sorties | Les 5 pages Stocks (M31) | Liste de courses générée à partir des articles « Stock bas » |
| Terrain › Avis ménage | Note de propreté en 5 niveaux et commentaire, par réservation | Avis ménages (N04) | Moyenne par logement et par prestataire |
| Voyageurs › Messages | Boîte unique : plateformes, WhatsApp, e-mail ; conversation liée à la réservation ; modèles ; IA avec pause | Boite de reception, Templates, WhatsApp Voyageurs, Discussion (M10, M11, M12, M16, M18, N01, N02) | Raison de chaque escalade affichée ; discussion d'équipe rattachée au séjour |
| Voyageurs › Fiches voyageurs | Coordonnées, langue, historique des séjours, consentements, export ou suppression RGPD | Nouveau : aucune page équivalente dans l'app (M48) | Fichier clients pour faire revenir tes voyageurs en réservation directe |
| Voyageurs › Services | Catalogue, demandes à valider, commandes, chiffre d'affaires des services | Liste des services, Liste des services demandés, Commandes (M21) | Catalogue commun, activable logement par logement |
| Voyageurs › Réclamations et avis | Réclamations (titre, réservation, priorité, statut, réglée ou non) ; avis laissés sur les plateformes (note, commentaire, avec ou sans réponse) | Réclamations, Avis clients (N03, N17) | Lien direct avec la conversation du voyageur ; lien vers chaque avis à traiter sur sa plateforme |
| Automatisations › Auto-actions | Liste, création en 4 étapes, test, journal | Auto Actions, hors menu pour le rôle Manager chez GuestLucky (M15) | Rubrique visible ; défauts reconnus par GuestLucky corrigés (voir Automatisations) |
| Automatisations › IA voyageurs | Réglage par défaut et par logement, délai de réponse, Mode Tranquille | Paramètres IA (M10, M11, M14) | IA prête sans clé à fournir ; compteur d'activité fiable ; alerte sur le tableau de bord dès que l'IA ne répond plus |
| Propriétaires › Propriétaires | Prospects (mini CRM) jusqu'à la signature ; fiche (coordonnées, IBAN, logements, commission, mandat SEPA, compte de paiement, documents), invitation à l'espace propriétaire, contrôle des réservations, dépôt de facture | Comptes (Propriétaires, Prospects), Controle & saisie, mandats SEPA (M40, M41, M42, M43, N15) | Prospect converti en propriétaire en 1 clic ; IBAN sur la fiche ; alerte avant l'échéance d'un mandat |
| Propriétaires › Relevés | Relevés et factures mensuels par propriétaire, aperçu avant envoi | Facturation auto (M35, M41) | Envoi automatique le 1er du mois |
| Finances › Factures | Émises, reçues et automatiques dans une seule liste ; facturation électronique, avec vérification d'un client dans l'annuaire officiel | Mes factures émises, Factures reçues, Facturation auto, Facturation électronique, Annuaire e-invoicing (M34, N11) | Une liste filtrable au lieu de 4 pages |
| Finances › Paiements | Prestataires à payer, prélèvements SEPA, versements des plateformes | Facturations prestataire, Prélèvements SEPA, Relevé Airbnb (M33, M35, N09, N16) | Rapprochement des versements des plateformes, comme le Relevé Airbnb de GuestLucky (import du CSV des transactions), étendu à Booking.com |
| Finances › Réglages | Profil légal, clients, articles ; taux de commission (par défaut, par propriétaire, par logement), assiette de la commission (ménage, linge), forfaits par logement, montants déjà TTC | Profil legal, Clients, Articles, Paramétrage facturation (N10) | Tout le paramétrage de facturation au même endroit, avec l'ordre de priorité des taux affiché |
| Pilotage › Statistiques | Chiffre d'affaires, occupation, ADR, RevPAR, séjour moyen, par logement, canal et propriétaire ; exports | Analyses (M45) | Alerte quand un indicateur décroche ; chiffres calculés sur la période d'activité réelle |
| Pilotage › Revenus | Revenus de la conciergerie par logement et propriétaire ; taxe de séjour ; cash-flow par logement | Revenus conciergerie (M36, M38, M39) | Détail de chaque commission : assiette, taux appliqué et d'où vient ce taux |
| Pilotage › Marché (option) | Estimations, concurrents, saisonnalité | Market Intelligence (M08, N08) | Branché seulement si tu prends un fournisseur de données |
| Réglages › Équipe | Membres, rôles cumulables, logements et magasins accessibles, visibilité du calendrier, coordonnées du voyageur visibles ou non, statut (salarié, indépendant, entreprise), disponibilités | Comptes › Membres équipe ; rôles Manager, Menage, Technicien, Proprietaire (M32) | Droits lisibles ; chaque rôle ne voit que ce qu'il peut ouvrir |
| Réglages › Paramètres | Profil (nom affiché, logo, adresse d'envoi des e-mails, ton), notifications (9 événements, plusieurs canaux), prises, serveur MCP, import depuis GuestLucky ou par fichier Excel | Profil, Réglage de notifications, Clé MCP, Serrures connectées, Importation (M52, M54, M56, N07) | Notifications sans app tierce ; tout réglage modifiable sans toucher au code |
| Réglages › Conformité | État des risques par logement (Géorisques), mode gouvernance propriétaire (point ouvert), journal d'audit, sauvegardes, export complet, registre loi Hoguet si carte G | État des risques, Mode gouvernance (M46, M47, M51, N18) ; le reste n'existe pas dans l'app (M48 à M50) | Tableau de conformité : ce qui est à jour, ce qui manque ; rappel avant l'expiration de l'état des risques (6 mois) |

**Remplacés** : le Channel Manager (M01) par la prise canaux ; le Booking Engine (paramètres, gestion des logements, création du site, M05) par le site public F&T ; les apps mobiles (M57, M58) et Lucky Clean (M26) par l'app équipe installable, avec alertes WhatsApp ; LuckyCover (M59) par une prise optionnelle ; Lucky Copilot (M13) par l'assistant disponible sur chaque page.

**Mis de côté tant que F&T sert ta seule conciergerie** : Abonnement, Facturation des abonnements et Affiliation (M53, N13), support client intégré (M55) et module « Gouvernance propriétaire » (M51), vu avec le compte admin : le reprendre ou non dépend de ta situation au regard de la loi Hoguet (point ouvert).

## Site public et espaces externes

Quatre espaces s'ouvrent hors du back-office ; le site public est entièrement nouveau, car celui de GuestLucky vend un logiciel alors que le tien doit remplir ton parc.

| Espace | Pages | Reprend | Amélioration proposée |
| --- | --- | --- | --- |
| Site public | Page d'entrée : choix F&T ou Premium (existe déjà ; Premium reste hors de ce cahier des charges). Partie F&T : accueil ; propriétaires (offre, estimation de revenus, prise de rendez-vous, formulaire « confier mon logement ») ; voyageurs (catalogue avec recherche par dates, fiche logement, réservation et paiement en ligne) ; à propos ; FAQ ; contact ; pages légales | M05 | Parcours propriétaire complet ; réservation directe sans module tiers |
| Espace propriétaire | Tableau de bord (revenus, occupation) ; réservations ; relevés mensuels ; factures ; documents ; messages ; profil ; assurance en option ; si le mode gouvernance est retenu, décisions de calendrier et rapport mensuel à valider | M41, M51 | Documents signés et messagerie avec la conciergerie |
| Espace voyageur (un lien par séjour) | Accueil (bienvenue, dates, logement, carte) ; pré-check-in ; livret (arrivée, maison, Wi-Fi, départ) ; services et paiements (caution, extras) ; réclamation avec motifs ; avis sur le ménage ; autour de moi ; contact de l'hôte | M19, M20, M21, M22, M30, N06 | Comme GuestLucky : ouverture à J-X avec compte à rebours, livret verrouillé jusqu'à la caution, informations fermées après le départ. En plus : montant de la caution toujours affiché, vrai formulaire de pré-check-in, traductions relues, aux couleurs de F&T |
| App équipe | Mes missions (liste, planning) ; détail d'une mission (accès, check-list, photos, validation) ; signaler un incident ; signaler un manque de stock ; mes factures ; mes disponibilités | M25 à M29, M57 | Fonctionne sans réseau, puis synchronise |

Les propriétaires voient leurs réservations sans les coordonnées des voyageurs : ces données personnelles restent dans le back-office.

## Modèle de données

F&T manipule 36 objets ; le logement et la réservation sont au centre. Champs et listes de valeurs reprennent ceux vus dans GuestLucky ; ce que F&T ajoute est marqué « (ajout) ».

| Objet | Champs principaux | Listes de valeurs et statuts | Lié à | Reprend |
| --- | --- | --- | --- | --- |
| Utilisateur | Nom, prénoms, e-mail, téléphone, adresse, entreprise, photo, préférences de notification ; pour l'équipe : statut de travail, logements et magasins accessibles, visibilité du calendrier, coordonnées du voyageur visibles ou non | Rôles cumulables : Administrateur (ajout), Gestionnaire (Manager), Ménage, Technicien, Comptable (ajout), Propriétaire ; statut de travail : Salarié, Indépendant, Entreprise ; calendrier : ses missions ou toutes les missions disponibles | Tous les espaces | M32, M52 |
| Propriétaire | Nom, prénoms, e-mail, téléphone, adresse, IBAN (ajout), logements, taux de commission propre (sinon celui par défaut), forfait consommables par mois, clés Stripe, client comptable, mandat SEPA, accès à l'espace propriétaire | — | Logements, relevés, factures, documents | M40, M42 |
| Logement | Titre public, titre interne, couleur, nombre de chambres, adresse et complément, identifiant public, langue par défaut, propriétaire, prestataires dédiés, montant de caution, pré-check-in, photos, heures d'arrivée et de départ, fuseau horaire, devise, prix du ménage, lits par taille, machine à café, code d'accès manuel | Statut : actif, archivé ; pré-check-in : Autorisé, Refusé ; langues : FR, EN, ES, PT, DE, plus IT et NL (ajout) | Propriétaire, réservations, missions, stock, livret, services, synchronisation | M09, M24 |
| Synchronisation | Méthode, identifiants chez le partenaire (Property ID, Room ID), liens iCal entrants et sortants | Standard ICS, API du partenaire canaux | Logement, prise canaux | M01, M02 |
| Règle de prix | Prix de base, multiplicateur, voyageurs inclus, suppléments (voyageur, enfant), séjours minimum et maximum, préavis, réservation au plus tôt, battement après départ, remises de 2 à 28 nuits, Early Bird, Last Minute, frais (ménage, animaux, station, linge, gestion), taxes ; saisons (nom, dates, prix par nuit, nuits minimum, couleur) ; règles dynamiques (logement ou tous, priorité, conditions, ajustement, prix plancher et plafond, active ou en pause) ; coefficient par canal ; historique (ajout) | Restrictions : Bloqué, Arrivées interdites, Départs interdits, Arrivées et départs interdits ; types de règles : Saisonnier, Last minute, Early bird, Durée de séjour, Jour de la semaine, Événement, Boost d'occupation, Comble-trou ; ajustement : %, montant fixe, prix absolu | Logement | M06, M07 |
| Réservation | Code, identifiant unique, réf. canal, source, dates et heures, nuits, voyageurs (adultes, enfants, bébés), montants (total TTC, ménage, commission canal, taxe de séjour, versement hôte, prix par nuit, devise), transport (vol, aéroport, heure), remarques | Canal : Airbnb, Booking.com, Vrbo, Abritel, Expedia, Direct, Manuel ; statut : Confirmée, En attente, Paiement en cours, Annulée, Remboursée ; période : À venir, En cours, Terminée ; pré-check-in autorisé ou refusé ; paiement : Payé, En attente, Partiel | Logement, voyageur, paiements, caution, services, messages, missions, tags | M04, M05 |
| Voyageur | Prénom, nom, e-mail, téléphone, langue, adresse, code postal, ville, pays ; historique et consentements (ajout) | — | Réservations, conversations | M48 |
| Tag | Nom (par exemple caution\_paid), posé à la main ou par une automatisation | — | Réservations, automatisations | N12 |
| Caution | Montant, état, compte Stripe (gestionnaire ou propriétaire), lien de paiement ; empreinte bancaire, débitée depuis le séjour si besoin ; déblocage manuel du livret avec motif, précision, auteur et date (ajout) | État noté à la main en attendant Stripe : Demandée, Reçue, Rendue, Retenue ; états Stripe ensuite : Valide, Expirée, Débitée ; motifs de déblocage : Caution déposée en chèque, Caution déposée en espèces, Réservation hors contrat, Pas de caution requise, Autre | Réservation, paiement, livret | M22 |
| Conversation et message | Canal, auteur (voyageur, IA, humain), réservation liée, pièces jointes | Non lu, IA en attente, envoyé ; IA : active, pause 30 min, pause 1 h, désactivée | Réservation, voyageur | M10, M18, N01 |
| Modèle de message | Nom, ordre, description, icône, couleur, contenu avec variables ; langue (ajout) | — | Automatisations, conversations | M16 |
| Automatisation | Nom, statut, description, événement, conditions, actions ; journal (exécutions, dernière, erreurs) | Voir la section Automatisations | Réservations, messages, tags | M15 |
| Réglage IA | Fournisseur, modèle, instructions principales, prompt système, délai de réponse, mots-clés exclus, créativité, longueur maximale, réponses automatiques ou simples suggestions, portée (global ou logement) | Actif, inactif | Logements, conversations | M10, M11 |
| Mission | Type, logement, réservation liée (facultative), moment (avant l'arrivée ou après le départ), date, membres, tarif et unité, description, note, photos, check-list | Type : Ménage, Intervention, Autre ; statut : À faire, Disponible, En cours, Terminé, Annulé, plus « Non assignée » selon l'aide ; validation : Fait, Pas fait ; unité : euro, heure | Logement, réservation, membres d'équipe | M25, M26 |
| Mission récurrente | Titre, dates de début et de fin, fréquence, personnel | — | Logement, missions | N05 |
| Check-list | Éléments à vérifier, instructions pour le prestataire ; photos exigées (ajout) | — | Logement, missions | M26 |
| Incident | Logement, réservation, description, photos, affecté à ; coût et refacturation (ajout) | Type : Rien à déclarer, Extra ménage, Draps à facturer, Produit hors service, Produit cassé, Produit manquant, Plusieurs incidents, Divers, Rapport de visite, Produit à racheter ; priorité : Basse, Normal, Urgent ; statut : Réglé ou Non réglé à l'écran, Ouvert, En cours, Résolu, Fermé dans l'aide (F&T garde les 4 étapes) | Logement, réservation, mission | M29 |
| Réclamation | Titre, réservation, réservataire, description | Priorité : Basse, Normal, Urgent ; statut : Ouverte, En cours, Résolue, Fermée (d'après l'aide) ; réglée ou non | Réservation, conversation | N03 |
| Avis ménage | Note, commentaire, auteur, réservation | Extrêmement propre, Très propre, Assez propre, Pas très propre, Pas du tout propre | Réservation, mission, logement | N04 |
| Article de stock | Nom, catégorie, magasin, quantité, seuil minimum (« Stock bas ») | Mouvement : Entrée, Sortie ; motif : Réassort fournisseur, Ménage, Casse, Perte, Inventaire, Autre | Logement, magasin, transferts | M31 |
| Magasin | Nom, adresse, type (Local commercial, Femme de ménage, Blanchisserie) | — | Articles, transferts | M31 |
| Service et commande | Titre, prix, type de paiement, lien externe, validation manuelle, délai de commande (heures avant l'arrivée, heure limite), description, message et procédure après achat, logements liés, photo (ajout) ; demande et commande par séjour | Paiement : Stripe, externe, manuel ; demande : En attente, Acceptée, Refusée ; commande : Réglée, En attente | Réservation, paiement | M21 |
| Livret d'accueil | Blocs (titre, icône, contenu, visible avant l'accès ou non), couleurs, police, logo, photos, instructions d'arrivée et de départ (photos, vidéo), bons plans, idées de visite | Déverrouillage : jours avant l'arrivée, heure, caution réglée ; fermeture après le départ | Logement, réservation | M19, N06 |
| Paiement | Montant, objet, statut, référence chez le prestataire de paiement ; paie des prestataires : Non facturée, Facturée non payée, Payée | — | Réservation, service, caution, facture | M33 |
| Facture | Émetteur, client (propriétaire importé automatiquement, entreprise avec SIRET et TVA, ou particulier), lignes tirées du catalogue d'articles (prix HT, TVA de 0 à 20 %, unité, montant fixe ou en %), numéro (préfixe et compteur, sans trou), dates, délai et pénalités, format Factur-X | Brouillon, Émise, Envoyée, Payée, Annulée, Avoir émis ; factures reçues : En attente, Réglée | Propriétaire, prestataire, voyageur | M34, M35, N11 |
| Profil légal | Raison sociale, forme juridique, SIRET, APE, TVA, capital, adresse, contacts, IBAN, BIC, logo, numérotation, conditions de paiement, mentions légales | — | Factures, relevés, mentions légales du site | N10 |
| Réglage de facturation par logement | Commission (%), tarif ménage, forfait linge, montants TTC ou non, assiette de commission, déductions | — | Logement, relevés | M35 |
| Relevé propriétaire | Période, réservations retenues par date d'arrivée, commissions, ménages, total | — | Propriétaire, logements | M41 |
| Mandat SEPA | Propriétaire, date de signature, délai de prénotification | — | Propriétaire, factures | N09 |
| Taxe de séjour | Commune, tarif, montants collectés, déclaration | — | Réservations | M38 |
| Document | Type (mandat de gestion, contrat, pièce justificative), fichier, signature, date d'échéance (ajout) | — | Propriétaire, logement | M42, M46 |
| Journal d'audit | Qui, quoi, quand, depuis où | — | Tous les objets | M47 |
| Notification | Événement, canal, destinataire, contenu, statut | Événements : Réservations, Mission terminée, Réclamation, Incident, Vente de service, Facture émise, Facture traitée, Stock, Notation du voyageur ; canaux : e-mail, notification web, app, WhatsApp (ajout) | Tous les espaces | M54 |
| Prospect | Nom, prénoms, e-mail, téléphone, entreprise, adresse personnelle, adresse du logement, nombre de pièces, code postal, ville, description | Nouveau, Contacté, À rappeler, Sans suite, Converti | Propriétaire, après conversion | N15 |
| Avis client | Plateforme, logement, réservation, note, notes par catégorie, commentaire, réponse | Avec ou sans réponse | Logement, réservation | N17 |
| État des risques | Logement, date, risques recensés, rapport, éléments à compléter par le propriétaire | Jamais généré ; à jour ou expiré après 6 mois (ajout) | Logement, propriétaire | M46, N18 |

## Rôles et droits

Six rôles sont prévus, cumulables comme chez GuestLucky. GuestLucky en a 4 : Manager (le Gestionnaire), Menage et Technicien (l'Équipe terrain), Proprietaire ; F&T ajoute Administrateur, Comptable et Voyageur. Règle F&T : le menu n'affiche que ce que le rôle peut ouvrir, alors que chez GuestLucky le rôle Manager voit 4 pages qui lui sont refusées. Chez GuestLucky, le compte admin règle les droits par rôle, par logement et par magasin, avec la visibilité du calendrier et des coordonnées du voyageur ; la matrice ci-dessous reprend ces réglages et reste une proposition.

✅ accès complet · ⚠️ accès limité à ce qui le concerne · ❌ aucun accès

| Menu | Administrateur | Gestionnaire | Équipe terrain | Comptable | Propriétaire | Voyageur | Précisions |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Tableau de bord | ✅ | ✅ | ⚠️ | ❌ | ⚠️ | ❌ | Équipe : ses missions du jour. Propriétaire : ses logements |
| Réservations et calendrier | ✅ | ✅ | ⚠️ | ⚠️ | ⚠️ | ⚠️ | Équipe : dates de ses missions. Comptable : montants. Propriétaire : sans les coordonnées des voyageurs. Voyageur : son séjour |
| Cautions | ✅ | ✅ | ❌ | ⚠️ | ❌ | ⚠️ | Comptable : lecture. Voyageur : payer la sienne |
| Logements | ✅ | ✅ | ⚠️ | ❌ | ⚠️ | ⚠️ | Équipe : accès et check-list de ses missions. Propriétaire : lecture. Voyageur : livret et accès de son séjour |
| Tarifs | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | — |
| Missions, incidents, avis ménage | ✅ | ✅ | ⚠️ | ❌ | ⚠️ | ⚠️ | Équipe : ses missions, signaler un incident. Propriétaire : incidents de ses logements. Voyageur : signaler un incident |
| Stock | ✅ | ✅ | ⚠️ | ❌ | ❌ | ❌ | Équipe : signaler un manque, enregistrer une sortie |
| Messages | ✅ | ✅ | ❌ | ❌ | ❌ | ⚠️ | Voyageur : sa conversation |
| Fiches voyageurs | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | — |
| Services et réclamations | ✅ | ✅ | ❌ | ❌ | ❌ | ⚠️ | Voyageur : commander, payer, réclamer |
| Automatisations et IA | ✅ | ⚠️ | ❌ | ❌ | ❌ | ❌ | Gestionnaire : activer ou couper, sans créer |
| Propriétaires et relevés | ✅ | ✅ | ❌ | ⚠️ | ⚠️ | ❌ | Comptable : lecture. Propriétaire : son profil et ses relevés |
| Finances | ✅ | ⚠️ | ⚠️ | ⚠️ | ⚠️ | ⚠️ | Gestionnaire : consultation et facturation. Comptable : lecture et exports. Autres : leurs propres factures ou relevés |
| Pilotage | ✅ | ✅ | ❌ | ⚠️ | ⚠️ | ❌ | Comptable : lecture. Propriétaire : ses logements |
| Équipe | ✅ | ⚠️ | ⚠️ | ❌ | ❌ | ❌ | Gestionnaire : planifier. Équipe : ses disponibilités |
| Paramètres et prises | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | — |
| Conformité | ✅ | ⚠️ | ❌ | ⚠️ | ❌ | ❌ | Gestionnaire : lecture du journal. Comptable : exports |
| Assistant IA | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | Chaque action proposée reste à valider |

## Connecteurs

Chaque service externe se branche sur sa propre prise ; F&T n'en dépend jamais directement, ce qui permet de changer de fournisseur sans reconstruire.

| Prise | Ce que F&T lui demande | Fournisseur | Reprend | État |
| --- | --- | --- | --- | --- |
| Canaux (Airbnb, Booking.com, Abritel, Vrbo, Expedia) | Recevoir réservations et messages ; envoyer prix, disponibilités, restrictions et réponses | Partenaire payant à choisir. Piste principale : Beds24, celui de GuestLucky (Booking.com s'y connecte sous le nom « ChannelSync », lien à confirmer) ; autre option vue dans l'app : Smoobu | M01, M03, M18 | À choisir |
| Calendriers iCal | Importer et exporter les disponibilités, en secours | Standard ICS, sans fournisseur | M02 | Prévu |
| Paiement | Réservation directe, caution (empreinte bancaire), services ; prélèvements SEPA des propriétaires ; comptes séparés par propriétaire | Stripe, comme GuestLucky | M21, M22, M33, N09 | À configurer |
| WhatsApp | Missions de ménage, messages voyageurs, alertes | API WhatsApp Business officielle, plus sûre qu'un numéro relié par QR code comme chez GuestLucky | M12, M26, N01 | À choisir |
| IA | Brouillons et réponses aux voyageurs, assistant du gestionnaire | Fournisseur à choisir (GuestLucky : OpenAI ou Gemini, avec ta propre clé) | M10, M13 | À choisir |
| Serveur MCP | Piloter F&T depuis Claude ou ChatGPT : consulter, créer, avec confirmation avant chaque action | Intégré à F&T, comme la Clé MCP de GuestLucky | N07 | Optionnel |
| Serrures connectées | Code unique par séjour, envoyé la veille, désactivé au départ ; code manuel pour les logements sans serrure | Selon tes serrures : Igloohome, Nuki, TTLock, comme GuestLucky, connectées par clé ou autorisation, jamais par mot de passe | M30 | À confirmer |
| E-mail, SMS et notifications | Notifications, documents, relances ; alertes sur téléphone sans app tierce | Service d'envoi à choisir ; notifications web de l'app | M54 | À choisir |
| Prix dynamiques | Prix ajustés à la demande et aux événements | PriceLabs (connexion gratuite chez GuestLucky, abonnement à part) | M07 | Optionnel |
| Données de marché | Estimations, concurrents, saisonnalité | Fournisseur à choisir (Market Intelligence chez GuestLucky) | M08, N08 | Optionnel |
| Webhook sortant | Prévenir un outil externe quand une règle se déclenche | Intégré à F&T | M15 | Prévu |
| Comptabilité | Exports FEC, CSV et Excel | Fichiers, sans abonnement ; logiciel comptable en option (GuestLucky propose Zoho) | M37 | Prévu |
| Facturation électronique | Réception dès septembre 2026, émission dès septembre 2027, au format légal ; vérification d'un client dans l'annuaire officiel | Plateforme agréée, à cadrer avec ton comptable | M34 | À cadrer |
| Signature électronique | Mandats SEPA et contrats des propriétaires | Service à choisir | M42 | À choisir |
| Import GuestLucky | Reprise des logements, réservations, voyageurs, modèles et auto-actions | Export Excel et calendriers ICS de GuestLucky, ou données du partenaire canaux ; aucun export complet trouvé dans l'app | M50 | Prévu |
| Assurance | Casse, ménage imprévu, perte de revenus, pour les propriétaires | LuckyCover (assureur Seyna) ou autre assureur | M59 | Optionnel |
| Données des risques | Rapport « État des risques » par logement, à renouveler tous les 6 mois | Géorisques, service public, comme GuestLucky | M46, N18 | Prévu |

**Comment marche une prise.** F&T parle une seule langue interne : « réservation », « disponibilité », « prix », « message ». Pour chaque fournisseur, un adaptateur traduit cette langue dans la sienne. Changer de partenaire revient à écrire un nouvel adaptateur, sans toucher au reste.

**À vérifier en choisissant le partenaire canaux** : qu'il soit connecté officiellement à Airbnb et Booking.com ; qu'il transmette les messages des voyageurs dans les deux sens (sinon l'IA de F&T ne pourra pas répondre sur ces plateformes) ; qu'il ouvre une API à ton outil ; son prix par logement. Beds24 est la piste la plus directe : GuestLucky s'appuie dessus, et son aide prévoit même de brancher son propre compte Beds24 en « mode API directe ». Ces quatre points restent à confirmer auprès de Beds24. Le compte admin de GuestLucky montre aussi les étapes à prévoir dans F&T : connexion avec le compte propriétaire des annonces, jamais en co-hôte ; autorisation directe pour Airbnb ; demande traitée en 24 à 48 h pour Booking.com ; association de chaque logement à ses identifiants chez le partenaire ; coefficient qui majore les prix envoyés pour compenser la commission (×1,155 par défaut chez GuestLucky).

## Automatisations

F&T reprend le moteur d'auto-actions de GuestLucky (événement, conditions, actions) et corrige les défauts que GuestLucky reconnaît lui-même dans son guide des auto-actions.

| Élément | Repris de GuestLucky | Amélioration F&T |
| --- | --- | --- |
| Événements | Nouvelle réservation, Réservation confirmée, Annulation, Réservation modifiée, Relatif au check-in (J-X ou J+X, à une heure de 0 à 23 h, heure du logement), Relatif au checkout, Tag ajouté, Tag retiré, Message reçu, À la demande | Tous fonctionnent (chez GuestLucky, « Réservation modifiée » ne part pas et « Tag retiré » seulement à la main) ; un seul événement pour une nouvelle réservation, donc pas de doublon ; ajouts : mission terminée, incident ouvert, stock sous le seuil, caution payée, paiement en retard |
| Conditions | Canal, Logement, Statut, Tag présent ou absent, Nuits, Voyageurs et Prix minimum ou maximum, Check-in après ou avant une date, Pays du voyageur | Choix « inclure » ou « exclure » explicite pour plusieurs logements ; calendrier au lieu d'une date tapée ; condition ajoutée : langue du voyageur ; un pays inconnu est ignoré au lieu de bloquer l'envoi |
| Actions | Envoyer un message (plateforme), Envoyer un email (à toi seulement), Notification Catapush, Ajouter ou retirer un tag, Webhook HTTP (POST ou GET), Demander la caution (Stripe) ; chaque action peut attendre un délai en minutes | E-mail au voyageur aussi ; notification dans l'app ; créer une mission ; générer un code de serrure ; envoyer un relevé ; un tag posé par une règle peut en déclencher une autre, avec un garde-fou contre les boucles |
| Variables | Prénom et nom du voyageur, dates et heures, nuits, voyageurs, logement, adresse, code de réservation, prix, canal, code d'accès et ses dates, lien et montant de la caution, liens du pré-check-in et du livret, code d'accès manuel | Variables de la conciergerie (nom, signature) ; alerte avant envoi si une variable est vide |
| Test | Aperçu « X de tes 30 dernières réservations correspondent » ; « Exécuter une auto-action » sur une réservation | Envoi test vers toi seul ; simulation sur une réservation passée |
| Journal | Nombre d'exécutions, dernière exécution, page de journal ; envois planifiés bloqués signalés sur la fiche réservation | Pour chaque réservation : quelles règles sont parties, lesquelles non, et pourquoi |
| Place dans le menu | Hors menu pour le rôle Manager, accessible depuis Templates ; dans le groupe Automatisations pour l'admin | Rubrique Automatisations à part entière |

Tes 5 auto-actions actuelles (Bienvenue, penalité, départ, Remerciement et avis, Instructions check-in) seront recréées telles quelles dans F&T. Les envois décrits par GuestLucky sur son site (Référentiel, section Automatisations) deviennent des modèles prêts à activer. Ajouts proposés :

- relevé envoyé à chaque propriétaire le 1er du mois ;
- rappel au voyageur si le pré-check-in n'est pas rempli à J-2 ;
- relance de la caution non payée à J-2, puisque le livret reste verrouillé sans elle ;
- alerte si un ménage n'est pas validé 2 h avant une arrivée ;
- alerte avant l'échéance d'un mandat propriétaire.

Le Mode Tranquille, mis en avant par GuestLucky mais introuvable dans son app (I45 du Référentiel), devient un vrai réglage global : les messages partent seuls et seules les alertes critiques remontent.

## Améliorations transverses

Dix-sept améliorations touchent tout F&T ; ce sont des propositions à garder ou à écarter, chacune avec sa raison. Les huit dernières viennent de l'exploration du dashboard.

| Amélioration | Pourquoi |
| --- | --- |
| Un site qui vend ta conciergerie aux propriétaires | Le site de GuestLucky vend un logiciel ; le tien doit remplir ton parc |
| Réservation directe intégrée | Chez GuestLucky, elle passe par un module à part, dont le statut d'option et le prix restent flous (I08, I42, I54) |
| Une fiche séjour unique | Réservation, paiements, messages, ménage et incidents au même endroit : moins de clics, moins d'oublis |
| Un journal lisible de l'IA et des automatisations | Laisser tourner en autopilote tout en gardant le contrôle |
| Un accès comptable en lecture seule | Ton comptable exporte lui-même, sans voir le reste |
| L'import depuis GuestLucky | Passer à F&T sans ressaisir logements, voyageurs et réservations |
| Le ton réglé une seule fois (tutoiement ou vouvoiement, registre) et appliqué à tous les messages | GuestLucky mélange les deux (U04, U10) ; par exemple, un ton chaleureux mais formel pour les voyageurs |
| L'accessibilité dès le départ : zoom autorisé, contrastes suffisants | Défaut relevé chez GuestLucky (U02) |
| Les sous-traitants déclarés dès la conception, IA comprise | Défaut relevé chez GuestLucky (I12) ; le RGPD impose d'informer les personnes sur les destinataires de leurs données |
| Un menu qui n'affiche que ce que chaque rôle peut ouvrir | Chez GuestLucky, le rôle Manager voit 4 pages qui s'ouvrent sur « Accès non autorisé » et 1 sur une erreur serveur (I33, I34) |
| Une seule source pour chaque chiffre | Chez GuestLucky, le rôle Manager voit 8 annonces ici et 0 logement là (I30, I31) ; même l'admin lit « Sans commission : 16 » pour 8 logements (I55) |
| Un état réel de l'IA | Chez GuestLucky, l'IA reste marquée « Actif » alors que sa configuration affiche « ne répond plus » depuis une erreur du 22/09/2026 (I32) |
| Des libellés relus, avec accents | Fautes et textes sans accents relevés chez GuestLucky (U11) |
| Des connexions aux services par clé ou autorisation, jamais par mot de passe | GuestLucky demande le mot de passe du compte TTLock (U13) |
| L'aide sur chaque page, comme GuestLucky | Son bouton « Aide » et ses tutoriels sont une bonne idée à garder (U14) |
| Un taux de commission avec un ordre de priorité affiché | GuestLucky le règle à 3 endroits (profil, propriétaire, logement) sans dire lequel l'emporte (I51) |
| Des statistiques calculées sur la période d'activité réelle | Chez GuestLucky, l'occupation annuelle compte les mois où tes logements n'étaient pas encore en ligne (U17) |

## Plan de réalisation

F&T se construit en 8 étapes, en 3 à 4 mois et demi à plein temps (ordre de grandeur, à vérifier après l'étape 2). Chaque module est construit directement dans sa version améliorée, décrite dans ce document. Ton site a déjà une partie du socle (connexion, espace du Gérant, logements et fiches, prospects, guide voyageur, portail propriétaire) : elle est réutilisée et complétée, pas refaite.

| Étape | Ce que tu obtiens | Durée |
| --- | --- | --- |
| 1. Préparer | État des lieux de ton site, base de travail séparée du site en ligne, branche de travail, documents du chantier dans le projet | 2 à 3 jours |
| 2. Fondations | Toutes les données prévues (en complétant les tables déjà créées sur ton site), droits, menu de la gestion dans ton espace du Gérant, accès de l'équipe et des propriétaires, paramètres, fausses données et comptes de test | 1 à 2 semaines |
| 3. Logements, comptes et site propriétaires | Fiches logements, livret d'accueil, propriétaires, prospects, équipe et droits ; pages propriétaires du site public | 2 à 3 semaines |
| 4. Réservations et site voyageurs | Fiche séjour, calendrier, tarifs par saison et règles, cautions et paiements notés à la main ; pages voyageurs du site public, avec demande de réservation sans paiement | 2 à 3 semaines |
| 5. Terrain | Ménage créé à chaque départ, app équipe sur téléphone utilisable sans réseau, check-lists, incidents, stock | 2 à 3 semaines |
| 6. Voyageurs | Espace voyageur, pré-check-in, services, réclamations, messagerie, IA, messages automatiques, assistant IA du gestionnaire | 2 à 3 semaines |
| 7. Propriétaires et finances | Espace propriétaire, relevés, factures, commissions, revenus | 2 à 3 semaines |
| 8. Pilotage | Tableau de bord, statistiques, conformité | 1 à 2 semaines |
| Plus tard | Mise en production sur des offres payantes ; Airbnb et Booking via le partenaire, paiements en ligne, prélèvements, facturation électronique, WhatsApp, serrures ; puis passage de GuestLucky à F&T | Quand tu le décides |

En attendant les branchements, les paiements et les cautions se notent à la main, et les réservations se saisissent ou s'importent par lien iCal (dates seulement). GuestLucky reste donc l'outil du quotidien jusque-là.

Le kit pour Claude Code se range dans ton projet, dans un dossier à part, `docs/gestion-locative/`, sans toucher aux fichiers existants : `regles-gestion-locative.md` (règles du chantier, adaptées à ton site), `cahier-des-charges-gestion.md` (ce document), `referentiel-guestlucky.md`, `plan-gestion-locative.md` (lots à cocher) et `demandes-claude-code.md` (demandes prêtes à coller).

## Points ouverts

L'exploration du dashboard, de l'espace voyageur et du compte admin a réglé les 6 premiers points, et ta feuille de route du 24/09/2026 le septième ; les 4 autres sont surtout des choix qui t'appartiennent.

- [x] Menu réel et libellés exacts, pour caler le back-office
- [x] Champs de chaque formulaire : logement, propriétaire, membre d'équipe, mission, service, réservation
- [x] Statuts réels des réservations, missions, incidents et factures
- [x] Réglages de l'IA, des automatisations et des notifications
- [x] Ce que ton plan GuestLucky inclut vraiment : Pro, pour 8 logements ; le « Basic » ne s'affichait qu'au rôle Manager (I29 du Référentiel)
- [x] Fonctionnement de la caution et contenu du module « Gouvernance propriétaire » (M51) : vus avec le compte admin (empreinte bancaire Stripe ; propriétaire qui décide de son calendrier et valide rapports et incidents)
- [x] Usage : F&T sert ta seule conciergerie, sans revente à d'autres (décidé dans ta feuille de route du 24/09/2026)
- [ ] Choisir le partenaire canaux (piste : Beds24) et vérifier avec lui les 4 points de la section Connecteurs
- [ ] Marques de tes serrures connectées, si tu en as
- [ ] Formulaire de pré-check-in : GuestLucky n'en montre aucun dans ton compte ; choisir les champs (pièce d'identité, signature du règlement, heure d'arrivée…)
- [ ] Décider si F&T reprend le mode gouvernance, où le propriétaire décide lui-même de ses prix et de son calendrier. GuestLucky le présente comme une protection au regard de la loi Hoguet pour une conciergerie sans carte G : à valider avec un juriste
