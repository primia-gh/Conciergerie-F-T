# Référentiel fonctionnel GuestLucky

Copie du document Claude « Référentiel fonctionnel GuestLucky », au 27/09/2026. Sert à reproduire fidèlement GuestLucky : champs, libellés, statuts, règles, incohérences à éviter.

## Comment lire ce document

Ce référentiel décrit GuestLucky pour servir de cahier des charges à F&T. Il se construit en 4 étapes ; les étapes 1 et 2 sont faites.

| Étape | Contenu | État |
| --- | --- | --- |
| 1. Site public et offre annoncée | Pages publiques, modules annoncés, plans, intégrations, incohérences | Faite le 26/09/2026 |
| 2. Dashboard en lecture seule | Écrans réels, actions, champs, paramètres, rôles | Faite le 26/09/2026, en lecture seule |
| 3. Tests sur compte d'essai | Créations, suppressions, cas limites | Optionnelle |
| 4. Tableau MASTER et synthèse | Une ligne par fonctionnalité, statistiques | À faire |

Chaque information porte un statut :

- **Observé** : vu directement sur une page ou un écran.
- **Documenté** : affirmé par GuestLucky (site, FAQ, CGU, blog), pas encore vu dans l'application.
- **Contradictoire** : documenté, mais deux sources publiques se contredisent.
- **Déduit** : conclusion tirée de plusieurs indices, signalée comme telle.
- **À vérifier** : absent, inaccessible ou impossible à confirmer à ce stade.
- **Pas encore disponible** : annoncé par GuestLucky comme en développement.

Depuis l'étape 2, ce qui a été vu dans l'application est « Observé » ; ce qui n'y a pas été trouvé reste « Documenté » ou passe « À vérifier ».

## Résumé exécutif

GuestLucky annonce 59 fonctionnalités réparties en 10 domaines, mais son site public se contredit sur 28 points, notamment les plans et le Channel Manager.

- **Positionnement** : un « Channel Manager + ERP » pour conciergeries, sous-loueurs et investisseurs, facturé par logement : Premium 5,99 € HT/mois, Pro 14,99 € HT/mois, Personnalisé sur devis au-delà de 50 logements.
- **Ce qui le distingue selon lui** : l'IA voyageurs (3 modes), Lucky Copilot (un assistant qui agit dans le compte), le ménage piloté par WhatsApp et le « Mode Tranquille » (autopilote).
- **Site public** : 37 URLs dans le sitemap et 6 pages hors sitemap, dont une ancienne page d'aide encore en ligne. Le site pousse vers la démo ; l'inscription libre existe, mais on ne l'atteint que depuis la page de connexion.
- **Statut des 59 fonctionnalités** : 1 observée, 45 documentées, 8 contradictoires, 3 à vérifier, 2 pas encore disponibles.
- **Plans flous** : un plan « Gratuit » est cité sur 4 pages sans jamais être décrit, et au moins 4 modules changent de plan d'une page à l'autre. Seul ton compte dira ce qui est réellement inclus.
- **Point clé pour F&T** : Airbnb n'ouvre plus son API aux nouveaux acteurs, et GuestLucky déclare lui-même passer par un prestataire pour son Channel Manager. Reconstruire cette brique n'est pas réaliste (voir « Lecture F&T »).

**Ce que l'étape 2 a montré dans l'app** : 44 des 59 fonctionnalités existent bien (dont 6 vues seulement avec le compte admin), et d'autres que le site ne cite pas.

- **Channel Manager** : GuestLucky s'appuie sur Beds24, nommé sur sa page Abonnement et dans ses réglages de prix ; Booking.com se connecte à « ChannelSync », toujours avec le compte propriétaire des annonces. Smoobu et l'iCal sont aussi proposés.
- **IA voyageurs** : elle fonctionne avec ta propre clé OpenAI ou Gemini. Sur le compte admin, elle est active sur Gemini pour tes 8 annonces et a envoyé 32 réponses, mais elle affiche « ne répond plus » depuis une erreur Gemini du 22/09/2026. Le rôle Manager ne voit aucune configuration.
- **Espace voyageur** : un lien par séjour (livret, services, réclamation, avis sur le ménage), verrouillé jusqu'au paiement de la caution et fermé après le départ ; aucun formulaire de pré-check-in n'y apparaît.
- **Fonctions absentes du site** : WhatsApp Voyageurs (5 € HT/mois par numéro), serveur MCP pour Claude et ChatGPT, Market Intelligence, réclamations, avis ménage, prélèvements SEPA, missions récurrentes, idées de visite.
- **Plan** : ton compte admin est en Pro, pour 8 logements sur 8. Le « Basic » vu d'abord ne s'affiche qu'au rôle Manager.
- **Compte admin** : un menu plus complet, 65 entrées en 10 groupes. Il ajoute Connexion channels, Revenue Management, Avis clients, Prospects, Importation et Conformité (état des risques, mode gouvernance).
- **Qualité** : 32 incohérences propres à l'app (I29 à I60), dont une caution demandée sans montant. Les 5 pages en erreur et plusieurs chiffres faux (plan, IA, propriétaires, logements) venaient du rôle Manager : le compte admin les voit correctement.
- **Introuvables** : Mode Tranquille, registre loi Hoguet, export RGPD, affectation géolocalisée ; le journal d'audit n'existe que dans le mode gouvernance, désactivé chez toi.

## Architecture fonctionnelle

GuestLucky s'organise autour d'une application web centrale, entourée d'espaces dédiés à chaque type d'utilisateur.

| Espace | Adresse | Utilisateurs | Rôle | Statut |
| --- | --- | --- | --- | --- |
| Site marketing | www.guestlucky.com | Visiteurs, prospects | Présenter l'offre, obtenir des démos et des inscrits aux lives | Observé |
| Application web | app.guestlucky.io | Gestionnaire, équipe, propriétaires | Annonces, réservations, calendrier, équipes, facturation, IA | Observé (étape 2) |
| Espace propriétaire | Dans l'application | Propriétaires (mandants) | Réservations, revenus, relevés, factures | Documenté ; décrit par l'aide de la page Propriétaires, non ouvert (l'admin peut s'y connecter à la place du propriétaire) |
| Espace voyageur | Liens envoyés au voyageur | Voyageurs | Livret d'accueil, pré-check-in, paiements (caution, services) | Observé, y compris côté voyageur pour 3 séjours |
| App « GuestLucky Team » | App Store, Google Play | Équipes ménage, prestataires | Missions, planning, photos, incidents, factures | Documenté |
| WhatsApp | Numéro GuestLucky | Prestataires ; gestionnaire (annoncé) | Missions de ménage ; commandes en langage naturel | Observé : options WhatsApp Voyageurs et Lucky Clean, non activées |
| Écosystème formation | guestlucky.com, lesousloueur.fr, Skool | Porteurs de projet | Academy, lives, podcast, communauté | Observé |

Le site et l'application sont édités par MA INDUSTRY LTD, société immatriculée à Hong Kong. Les apps mobiles sont publiées au nom de Sébastien More ; la page du bootcamp relève du Sous Loueur (BLUEMORE SARL).

## Cartographie du site public

Le site compte 37 URLs dans son sitemap et au moins 6 pages hors sitemap. Toutes partagent le même en-tête, sauf les pages d'inscription aux lives.

### Éléments communs (observés)

- **En-tête** : menu « Pour qui ? », « Fonctionnalités », « Tarifs », « Accompagnement » (Ressources offertes, GuestLucky Academy, Parler à un conseiller, À propos), « Événements », « Blog », « FAQ », « Contact », « Prendre rendez-vous » ; sélecteur FR / EN ; boutons « Se connecter » et « Prendre rendez-vous ».
- **Pop-up « Live découverte »** : annonce le live du jeudi 15 octobre 2026 à 18 h et renvoie vers la page d'inscription.
- **Bouton WhatsApp** flottant vers le support.
- **Bannière cookies** : « Refuser » ou « Accepter ».
- **Pied de page** : Produit, GuestLucky Academy (selon les pages), Contact (e-mail, WhatsApp, Instagram), Légal (mentions, CGV/CGU, confidentialité), lien vers l'app iOS sur certaines pages.
- **Mesure d'audience** : Google Tag Manager.

### Pages

| ID | Page | URL | Objectif | CTA principaux | Formulaires et interactions | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| P01 | Accueil | [/](https://www.guestlucky.com/) | Vendre l'outil tout-en-un et le Mode Tranquille | « Réserver ma démo offerte », « Voir le Mode Tranquille », « Contacter le support maintenant » | Comparatif « Sans / Avec Mode Tranquille », témoignages, bandeau de 15 logos partenaires, widget « Ateliers GuestLucky » | Observé |
| P02 | Pour qui ? | [pour-qui.html](https://www.guestlucky.com/pour-qui.html) | Parler à 3 profils : conciergerie Carte G, sous-loueur, investisseur | « Voir comment ça marche » | Onglets par profil ; grille « plan selon le nombre de logements » | Observé |
| P03 | Fonctionnalités | [fonctionnalites.html](https://www.guestlucky.com/fonctionnalites.html) | Détailler les modules par domaine | « Réserver ma démo », WhatsApp | 8 captures de l'application : tableau de bord, réservations, messages, missions, auto-actions, revenus, calendrier, Copilot | Observé |
| P04 | Tarifs | [tarifs.html](https://www.guestlucky.com/tarifs.html) | Présenter les plans | « Réserver une démo », « Nous contacter » | Bascule Mensuel / Annuel ; sélecteur du nombre de logements avec total ; FAQ | Observé |
| P05 | Démo | [demo.html](https://www.guestlucky.com/demo.html) | Pousser la prise de rendez-vous | « Choisir mon créneau » | Aucun formulaire | Observé |
| P06 | Réservation de démo | [rdv/site](https://www.guestlucky.com/rdv/site) | Choisir un créneau | — | Widget chargé en JavaScript, outil non identifié | À vérifier |
| P07 | Prendre rendez-vous | [rendez-vous.html](https://www.guestlucky.com/rendez-vous.html) | Aiguiller entre Academy et démo du logiciel | « Prendre rendez-vous », « Réserver une démo » | Deux cartes de choix | Observé |
| P08 | Rendez-vous accompagnement | [rendez-vous-accompagnement.html](https://www.guestlucky.com/rendez-vous-accompagnement.html) | Réserver un appel avec un conseiller formation | WhatsApp Academy, « Réserver une démo GuestLucky » | Widget de créneaux non rendu | À vérifier |
| P09 | FAQ | [faq.html](https://www.guestlucky.com/faq.html) | Lever les objections | « Écrire sur WhatsApp », « Réserver une démo » | Filtres : Tout, Tarifs, Produit & IA, Migration & onboarding, Sécurité & conformité, Support ; 27 questions dépliables | Observé |
| P10 | Contact | [contact.html](https://www.guestlucky.com/contact.html) | Orienter vers le bon canal | WhatsApp logiciel, WhatsApp Academy, e-mails, démo, « Aller dans mon compte », e-mail presse, e-mail RGPD | Aucun formulaire : liens WhatsApp pré-remplis et e-mails | Observé |
| P11 | À propos | [a-propos.html](https://www.guestlucky.com/a-propos.html) | Raconter l'histoire du fondateur | « S'inscrire au live découverte », WhatsApp | Frise chronologique, galerie photos | Observé |
| P12 | Ressources offertes | [formations.html](https://www.guestlucky.com/formations.html) | Capter des contacts pour la formation | 4 liens vers lesousloueur.fr | Filtres : Toutes, Sous-location, Conciergerie Airbnb | Observé |
| P13 | GuestLucky Academy | [formation-conciergerie-airbnb.html](https://www.guestlucky.com/formation-conciergerie-airbnb.html) | Vendre l'accompagnement : 55 h, 17 modules, 7 bonus | « Passer à l'action », « Réserver un appel » | FAQ ; paiement en 2 ou 4 fois annoncé, prix non affiché | Observé |
| P14 | Événements | [evenements.html](https://www.guestlucky.com/evenements.html) | Lister les lives à venir | « Je m'inscris au live » (×2), « Prendre rendez-vous » | 2 événements : live découverte le 15/10/2026, bootcamp le 18/10/2026 | Observé |
| P15 | Live découverte | [webinaire.html](https://www.guestlucky.com/webinaire.html) | Inscrire au webinaire produit | « M'inscrire au webinaire » | Prénom, Nom, Email, Téléphone (obligatoires) + consentement ; messages « Inscription en cours… » et « Inscription confirmée ! » ; date affichée : 16 juillet 2026 | Observé |
| P16 | Bootcamp | [atelier-conciergerie-et-sous-location.html](https://www.guestlucky.com/atelier-conciergerie-et-sous-location.html) | Inscrire au bootcamp du Sous Loueur | « Je réserve ma place » | Prénom, e-mail, téléphone + consentement e-mail/SMS/WhatsApp ; compte à rebours ; compteur de places ; vidéo | Observé |
| P17 | Podcast | [podcast.html](https://www.guestlucky.com/podcast.html) | Diffuser le podcast « Learn MORE » | « Ouvrir sur Ausha » | Lecteur Ausha intégré | Observé |
| P18 | Blog | [blog/](https://www.guestlucky.com/blog/) | Attirer du trafic (SEO) | « Lire l'article », « Nous écrire », « Demander à Lucky Copilot » (fonction non vérifiée) | 11 articles maison + 3 articles du partenaire locationcourteduree.fr | Observé |
| P19 | Articles de blog (11) | blog/\*.html | Guides, comparatifs, réglementation | « Réserver une démo » | Calculateurs annoncés dans 2 articles | Observé (liste) ; 2 articles lus |
| P20 | Mentions légales | [mentions-legales.html](https://www.guestlucky.com/mentions-legales.html) | Éditeur et hébergeur | — | — | Observé |
| P21 | CGV / CGU | [conditions-generales.html](https://www.guestlucky.com/conditions-generales.html) | Conditions de vente et d'utilisation, mises à jour le 15/05/2026 | — | — | Observé |
| P22 | Confidentialité | [politique-confidentialite.html](https://www.guestlucky.com/politique-confidentialite.html) | Données personnelles, mise à jour le 15/05/2026 | — | — | Observé |
| P23 | Ancienne aide | [aide-guestlucky/](https://www.guestlucky.com/aide-guestlucky/) | Ancien centre d'aide, hors navigation | — | 17 questions pas à pas, anciennes grilles tarifaires | Observé |
| P24 | Ancienne page Propriétaires | [proprietaires/](https://www.guestlucky.com/proprietaires/) | Présenter l'interface propriétaire (2025) | — | — | À vérifier : accès refusé à notre robot |
| P25 | Versions anglaises | \*-en.html (9 pages) | Traduire les pages principales | — | — | Existence observée ; contenu comparé sur Tarifs seulement |

### Articles du blog

- 24/06/2026 — [Loi anti-Airbnb 2024-2026 : ce qui change pour les conciergeries](https://www.guestlucky.com/blog/loi-anti-airbnb-2024-2026-conciergeries.html)
- 24/06/2026 — [IA voyageurs Airbnb : le guide complet 2026](https://www.guestlucky.com/blog/ia-voyageurs-airbnb-guide-complet-2026.html) (lu)
- 24/06/2026 — [Conciergerie Airbnb à Paris : le guide complet 2026](https://www.guestlucky.com/blog/conciergerie-airbnb-paris-guide-2026.html)
- 24/06/2026 — [GuestLucky vs Hospitable](https://www.guestlucky.com/blog/guestlucky-vs-hospitable-comparatif-2026.html)
- 24/06/2026 — [GuestLucky vs SuperHôte](https://www.guestlucky.com/blog/guestlucky-vs-superhote-comparatif-2026.html)
- 03/06/2026 — [Top 8 des logiciels de conciergerie Airbnb 2026](https://www.guestlucky.com/blog/meilleurs-logiciels-conciergerie-airbnb-2026.html)
- 03/06/2026 — [Combien coûte une conciergerie Airbnb en 2026 ?](https://www.guestlucky.com/blog/combien-coute-conciergerie-airbnb-2026.html) (calculateur)
- 03/06/2026 — [Mode Tranquille : automatiser sa conciergerie](https://www.guestlucky.com/blog/mode-tranquille-automatiser-conciergerie-airbnb-2026.html) (lu)
- 03/06/2026 — [Booking Engine vs Airbnb](https://www.guestlucky.com/blog/booking-engine-vs-airbnb-economies-direct-2026.html) (calculateur)
- 03/06/2026 — [10 KPIs en location courte durée](https://www.guestlucky.com/blog/10-kpis-location-courte-duree-revpar-occupation-2026.html)
- 25/05/2026 — [Channel Manager Airbnb : le guide complet 2026](https://www.guestlucky.com/blog/channel-manager-airbnb-guide-2026.html)

## Parcours utilisateurs observables

Le site oriente vers la démo et les lives ; l'inscription libre existe mais reste en retrait, et rien de ce qui suit l'inscription n'est encore observé.

| Parcours | Étapes | Ce qui est observé | Reste à vérifier |
| --- | --- | --- | --- |
| Visiteur vers démo | Accueil > « Réserver ma démo offerte » > page de créneaux > visio Google Meet | Boutons et pages jusqu'au widget de créneaux | Outil de réservation, champs demandés, e-mail de confirmation |
| Visiteur vers live | Pop-up ou Événements > page d'inscription > formulaire > « Inscription confirmée ! » > lien par e-mail | Formulaire (4 champs obligatoires + consentement), messages d'état | E-mail envoyé ; la page affiche une date passée |
| Visiteur vers compte (libre-service) | « Se connecter » > « Créer un compte » > formulaire > « Créer un compte » ; ou Google / Apple | Nom d'utilisateur, Email, Mot de passe, Confirmation du mot de passe, Prénom, Nom de famille, Téléphone (obligatoire), Adresse (optionnel) ; aucune case CGU visible | Choix du plan, essai, paiement, e-mail de bienvenue, premier écran de l'app |
| Connexion | Email + mot de passe + case anti-robot > « Se connecter » ; ou Google / Apple | Option « Rester connecté pendant 30 jours » ; message « Veuillez cocher la case Je ne suis pas un robot » | Double authentification, blocage après plusieurs échecs |
| Mot de passe oublié | « Mot de passe oublié ? » > Email > « Envoyer le lien » | Page et champ | Contenu et durée de validité du lien |
| Démarrage accompagné | Session de paramétrage offerte (30 min) ; onboarding complet payant (47 €) ; migration gratuite en 48 h | Documenté (FAQ, CGU) | Où on le demande dans l'app |
| Passage Premium vers Pro | L'équipe GuestLucky fait elle-même les connexions Airbnb, Booking, Abritel | Documenté (FAQ) | Écran de changement de plan, calcul au prorata |
| Résiliation | Depuis le compte, effet en fin de période, sans remboursement (CGU) | Documenté | Écran de résiliation (« 1 clic » ou « 2 clics » selon les pages) |
| Suppression du compte | Effacement sous 30 jours (FAQ) ou archivage 5 ans (confidentialité) | Contradictoire | Fonction de suppression dans l'app |

## Dashboard : carte des écrans (étape 2)

Au rôle Manager, l'application compte 46 entrées de menu en 8 groupes, 9 pages accessibles par l'en-tête et au moins 8 écrans hors menu ; 5 pages renvoient une erreur et 3 redirigent vers la page Abonnement. Le compte admin voit un menu plus complet, 65 entrées en 10 groupes, sans page en erreur (tableau plus bas).

Exploration faite le 26/09/2026 depuis ton compte, dans ton Chrome, en lecture seule : pages, onglets et fenêtres ouverts, rien d'enregistré, d'envoyé ni d'activé. Le premier compte porte le rôle « Manager » ; le compte admin (rôle « Client », titulaire de l'abonnement) a été parcouru le même jour, de la même façon. Les adresses sont relatives à app.guestlucky.io.

| Groupe du menu | Entrées (libellés exacts) | Adresses | Ce que la page permet | Constat |
| --- | --- | --- | --- | --- |
| — | Tableau de bord | /dashboard | Journée en cours (arrivées, départs, sur place, réservations reçues, cautions), liste « Bien démarrer » en 8 étapes, fil de la journée, ménages sans prestataire, messages sans réponse, chiffres du mois, 14 prochains jours, part des canaux, meilleurs logements ; bouton « Modifier le tableau de bord » | Observé |
| Réservations | Liste des réservations · Cautions · Ajouter une réservation · Controle & saisie · Relevé Airbnb | /dashboard/booking · /dashboard/cautions · /dashboard/booking/create · /dashboard/house\_owner/reservations · /dashboard/airbnb-releve | Liste filtrable et fiche séjour ; suivi des cautions Stripe ; saisie manuelle ; contrôle par propriétaire | Observé ; « Controle & saisie » affiche « Aucun propriétaire enregistré » ; « Relevé Airbnb » en erreur 403 |
| Réservations > Missions | Liste des missions · Calendrier · Missions récurrentes | /dashboard/manager/mission · /dashboard/calendar · /dashboard/manager/recursive\_mission | Missions de ménage et d'intervention, calendrier mois / semaine / jour, récurrences | Observé |
| Gestion > Annonces | Liste des annonces | /dashboard/listing | Fiche annonce en 9 onglets, livret d'accueil, bons plans, stock affilié | Observé ; « Nouvelle annonce » en erreur 403 |
| Communication | Lucky Copilot · Lucky Clean · WhatsApp Voyageurs · Discussion | /dashboard/copilote · /dashboard/whatsapp-menage · /dashboard/whatsapp-voyageurs · /guestlucky\_chat | Assistant IA du gestionnaire ; ménage piloté par WhatsApp ; WhatsApp des voyageurs ; messagerie interne | Observé ; Lucky Clean et WhatsApp Voyageurs sont des options non activées |
| Communication > Messagerie | Boite de reception · Paramètres IA · Templates | /dashboard/messages · /dashboard/messages/settings · /dashboard/messages/templates | Conversations voyageurs, réglages de l'IA, modèles de messages | Observé |
| Clients & réputation | Réclamations · Avis ménages | /dashboard/reclamation · /dashboard/cleaniness | Réclamations liées à une réservation ; notes de propreté | Observé |
| Opérations | Incidents · Liste des services · Liste des services demandés · Commandes · Mes articles · Catégorie article · Liste des magasins · Transfert de stock · Entrées / sorties | /dashboard/incident · /dashboard/service · /dashboard/service/requested · /dashboard/commande · /dashboard/stock · /dashboard/stock\_category · /dashboard/stock\_local · /dashboard/stock-transfers · /dashboard/stock/mouvements | Incidents, catalogue de services et commandes des voyageurs, stock par magasin | Observé ; création d'un service en erreur 403 |
| Facturation | Facturations prestataire · Profil legal · Clients · Articles · Mes factures émises · Factures reçues · Facturation électronique · Facturation auto · Prélèvements SEPA · Revenus conciergerie · Paramétrage facturation | /dashboard/billing · /dashboard/legal-profile · /dashboard/customers · /dashboard/products · /dashboard/invoices · /dashboard/invoices/received · /dashboard/enrollment · /dashboard/invoices/auto-bill · /dashboard/sepa · /dashboard/revenus-conciergerie · /dashboard/listings/billing-config | Paiement des prestataires, factures aux propriétaires, prélèvements, revenus de la conciergerie | Observé |
| Modules | Clé MCP (IA) · Booking Engine (Paramètres, Reservations, Gérer les logements, Création de votre site) · LuckyCover (Découvrir LuckyCover) | /dashboard/cle-mcp · /dashboard/addons/booking-engine · /dashboard/booking-engine/reservations · /dashboard/addons/booking-engine/site · /dashboard/luckycover/onboarding | Brancher Claude ou ChatGPT au compte ; réservation directe ; assurance à revendre aux propriétaires | Observé ; 3 entrées du Booking Engine redirigent vers la page Abonnement |
| Intégrations | Serrures connectées | /integrations/locks | Connexion Igloohome, Nuki, TTLock | Observé |
| En-tête | Calendrier · Analyses · Découvrir | /dashboard/channel-manager/calendar · /dashboard/analytics · /dashboard/dynamic-pricing | Calendrier multi-canaux ; statistiques ; offre de prix dynamiques | Observé ; « Découvrir » redirige vers l'offre Market Intelligence |
| Menu du compte | Profil d'utilisateur · Réglage de notifications · Abonnement · Affiliation · Facturation · Comptes | /dashboard/profile · /dashboard/notification · /dashboard/subscriptions/pricing · /dashboard/affiliate · /dashboard/my\_subscriptions · /dashboard/house\_owner | Profil, notifications, plans et options, parrainage, factures d'abonnement, comptes | Observé ; « Facturation » en erreur 500 ; « Comptes » en erreur 403 |
| Hors menu | Auto Actions · Idées de visite · Bons plans · Éditeur du livret · Fiche réservation · Conversation · Market Intelligence · Guide des auto-actions | /dashboard/auto-actions · /dashboard/visit-ideas · /dashboard/listing\_bp/:id/bon\_plan · /dashboard/listing/:id/livret · /dashboard/booking/:id · /dashboard/messages/conversation/:id · /dashboard/market-intelligence/upgrade · /docs/guide-auto-actions.html | Atteints seulement par un bouton (Templates, fiche annonce, liste des réservations, boîte de réception) | Observé |

Les erreurs portent une référence : « Accès non autorisé » (GL-403) pour 4 pages et « Erreur serveur » (GL-500) pour 1. Le compte admin ouvre ces 5 pages sans erreur : les refus venaient bien du rôle « Manager ». Chaque page a un bouton « Aide » (« A quoi sert cette page ? ») et souvent un tutoriel vidéo.

### Menu du compte admin

Le compte admin regroupe 65 entrées en 10 groupes, plus Tableau de bord, Missions et Comptes en tête ; 9 entrées mènent à l'offre Market Intelligence. Les entrées du groupe Channel Manager ouvrent les mêmes écrans que chez le Manager (liste des annonces, calendrier, réservations, messagerie).

| Groupe | Entrées (libellés exacts) | Nouveau par rapport au Manager |
| --- | --- | --- |
| — | Tableau de bord · Missions (Liste des missions, Calendrier, Missions récurrentes) · Comptes | Comptes s'ouvre : Propriétaires, Membres équipe, Prospects |
| Communication | Lucky Copilot · Lucky Clean · WhatsApp Voyageurs · Discussion | — |
| Channel Manager | Mes annonces (Liste des annonces, Connexion channels) · Calendrier · Reservations | Connexion channels |
| Revenue Management | Analytics · Tarification (Paramètres prix, Regles dynamiques) | Tarification |
| Automatisations | Messagerie (Boite de reception, Paramètres IA, Templates) · Auto Actions | Auto Actions entre dans le menu |
| Clients & Réputation | Réclamations & Avis (Réclamations, Avis ménages) · Avis clients | Avis clients |
| Opérations | Incidents · Services (3 entrées) · Stocks (5 entrées) · Importation (Importer les membres, Importer les annonces) | Importation |
| Conformité | État des risques · Mode gouvernance | Tout le groupe |
| Facturation | Les 11 entrées du Manager · Annuaire e-invoicing | Annuaire e-invoicing |
| Modules | PriceLabs · Clé MCP (IA) · Booking Engine (4 entrées) · Market Intelligence Premium (9 entrées) · LuckyCover | PriceLabs ; Market Intelligence dans le menu |
| Intégrations | Serrures connectées | Entre dans le menu |

Cautions, Controle & saisie et Relevé Airbnb ne sont plus dans ce menu mais s'ouvrent par leur adresse. Le menu du compte garde Profil, Abonnement, Affiliation, Facturation et Réglage de notifications.

## Dashboard : modules en détail (étape 2)

Voici, module par module, les champs, listes de valeurs et statuts vus dans l'app : c'est la matière première du cahier des charges F&T. Les libellés entre guillemets sont ceux de l'écran. Les trois dernières sous-sections ajoutent l'espace voyageur, les textes d'aide de chaque page et ce que montre le compte admin.

### Tableau de bord

- Bascule Hier / Aujourd'hui / Demain ; boutons « Calendrier », « Modifier le tableau de bord », « Nouvelle réservation ».
- Tuiles : Arrivées, Départs, Sur place, Reçues (réservations du jour), Cautions à prendre, Demain.
- « Bien démarrer » : liste de mise en route en 8 étapes, masquable.
- Alertes : ménage sans personne assignée, messages voyageurs sans réponse depuis moins de 7 jours.
- « Le fil de la journée » : arrivées et départs à l'heure près, ménages à faire, services et cautions, commandes ; pour un départ suivi d'une arrivée le même jour, la marge réelle du ménage (par exemple « 4,0 h de marge »).
- Chiffres du mois : à encaisser, déjà encaissé, déjà réservé, part du mois écoulé, occupation, prix moyen par nuit, frais de ménage, taxe de séjour à reverser ; avertissement quand des séjours remontent sans prix (calendriers reliés en iCal).
- Réservations reçues, messages sans réponse (pastille « IA active »), voyageurs sur place, remplissage des 14 prochains jours, part des canaux, meilleurs logements.

### Réservations

- **Liste** : colonnes #, Code résa, Canal, Guest, Listing, Statut, Checkin, Checkout, Prix, Paiement, Actions. Filtres : canal (Tous les canaux, Airbnb, Booking.com, Vrbo, Direct, Manuel), paiement (Tous paiements, Payé, En attente, Partiel), logement, période, recherche. Actions par ligne : Lien de pré-checkin, Voir la réservation, Contrôle & Saisie, Éditer la réservation, Annuler la réservation ; « Supprimer la réservation » et « Affecter » une mission (type, membres de l'équipe, description).
- **Fiche réservation** : en-tête avec canal, statut, voyageur, « + Tag », dates et nuits ; boutons « Exécuter une auto-action », « Envoyer un message » (11 modèles), « Modifier ». Onglets :
  - Résumé : code réservation, identifiant unique, réf. canal, source, logement, voyageur, prix total, versement hôte, commission, missions liées ;
  - Voyageur : prénom, nom, e-mail, téléphone, langue, adresse, code postal, ville, pays, adultes, enfants, bébés ;
  - Financier : prix total, ménage, commission canal, taxe de séjour, devise, statut du paiement, prix par nuit ;
  - Séjour : check-in, check-out, nuits, vol, aéroport, heure du vol, remarques ;
  - Services et Communication.
- **Livret verrouillé** : la fiche indique « Livret verrouillé » et propose « Débloquer le livret manuellement » avec un motif : Caution déposée en chèque, Caution déposée en espèces, Réservation hors contrat, Pas de caution requise, Autre (avec précision). Le livret s'ouvre donc normalement avec le paiement de la caution (déduit).
- **Nouvelle réservation**, 4 onglets : Essentiel (annonce, check-in, check-out, nuits), Voyageur (nom complet, e-mail, téléphone, nombre de voyageurs, adresse, remarques), Financier (montant TTC, ménage, commission, taxe de séjour), Transport (vol, aéroport, heure d'arrivée).
- **Cautions** : colonnes Voyageur, Séjour, Montant, État, Compte Stripe.
- **Réservations directes** (Booking Engine) : total, confirmées, chiffre d'affaires, en attente ; statuts Confirmée, En attente, Paiement en cours, Annulée, Remboursée ; colonnes Référence, Logement, Voyageur, Dates, Nuits, Montant, Statut, Créée le.

### Missions

- **Liste** : colonnes #, Annonce, Code, Status, Type, Personnel, Checkin, Checkout, Actions.
- **Mission** : type (MENAGE, INTERVENTION, AUTRES), réservation liée ou aucune, annonce, moment (Checkout ou Checkin), date, un ou plusieurs membres, tarif et unité (Euro (€), « Dolar ($) », Heure (h)), description, note. Actions : Valider la mission, Annuler la mission, Modifier le statut (Statut inchangé, Fait, Pas fait), Modifier, Supprimer.
- **Calendrier** : vues Mois, Semaine, Jour ; filtres de statut À faire, Disponible, En cours, Terminé, Annulé.
- **Missions récurrentes** : Titre, Date début, Date fin, Personnel, Détails ; « Nouvelle récurrence ».

### Annonces

- **Liste** : colonnes #, Nom, Adresse, Ménage, Checkin, Checkout, Propriétaire, Actions ; vues Cartes ou Liste ; filtre par propriétaire ; actions Modifier, Bons Plans, Affilier stock ; « Nouvelle annonce » en erreur 403.
- **Fiche annonce**, 9 onglets :
  - Général : titre de l'annonce, titre interne, nombre de chambres, couleur, pré-checkin (Autorisé, Refusé), photo de couverture, galerie, propriétaire, femmes de ménage dédiées, montant de la caution, adresse et complément, identifiant public, langue par défaut (Français, English, Spanish, Portuguese, German), lien pour une nouvelle réservation ;
  - Synchronisation : méthode (Standard – ICS, Channel Manager – API, Smoobu – API), ID Property, ID Room/Unit, URL Webhook, Custom Header, clé API et identifiant d'appartement Smoobu ;
  - Agendas : liens ICS, inutiles en mode API ;
  - Ménage : devise (12 au choix), prix du ménage, machine à café (Senseo, Capsule, Classique (filtre), Dolce Gusto, Tassimo, Nespresso, Café à grain), création automatique des missions, heures d'arrivée et de départ, fuseau horaire (métropole et outre-mer), lits par taille (200, 180, 160, 140, 90, canapé-lit, superposés), check-list (élément à vérifier, instructions pour le prestataire) ;
  - Accès : code manuel (boîte à clés, digicode), inséré dans les messages par la variable {code\_acces\_manuel}, et lien vers les serrures ;
  - Channel Manager : prix de base (Rack Rate), multiplicateur, voyageurs inclus, suppléments par voyageur et par enfant, capacité, séjours minimum et maximum, préavis, réservation au plus tôt, battement après départ, réservable le jour même, remises à partir de 2, 3, 4, 5, 6, 7, 14, 21 et 28 nuits, Early Bird, Last Minute, frais de ménage (dont court séjour et Booking), caution, taxes (% ou par personne), frais animaux, de station, de linge et de gestion, modèle de prix, rate plans Booking.com, horaires d'arrivée et de départ, Property ID, Room ID, lien iCal Abritel ; boutons « Demander la modification… » (Airbnb, Booking) et « Actualiser les données depuis… » ;
  - Livret d'accueil, Bons plans, Idées de visite : ci-dessous.
- **Livret d'accueil** (éditeur) : couleurs et police, logo de la conciergerie, photos du logement, blocs (titre, icône, contenu, visible ou non avant l'accès), instructions d'arrivée et de départ avec photos et vidéo (YouTube, Vimeo), déverrouillage (jours avant l'arrivée, heure d'activation), aperçu plein écran, retour aux blocs d'origine.
- **Bons plans** et **Idées de visite** : par logement (titre, description, lien Google Maps, lien du site), duplicables vers d'autres annonces.

### Messagerie et IA

- **Boîte de réception** : compteurs Non lus, IA en attente, Aujourd'hui ; filtres annonce, statut (Tous, Non lus), recherche ; « Synchroniser ».
- **Conversation** : réservation liée, modèles, configuration IA, actions rapides ; IA Active, Pause 30 min, Pause 1h, Désactiver ; « Régénérer réponse IA », « Insérer dans le chat », « Envoyer directement ».
- **Paramètres IA**, en 4 étapes :
  1. Connecte ton IA : ta propre clé OpenAI ou Google Gemini, marquée « À FAIRE » dans ton compte ;
  2. Comportement par défaut : interrupteur, fournisseur, modèle (conseillés : GPT-4o Mini ou Gemini 2.0 Flash), instructions principales (adresse, horaires, Wi-Fi, clés, règles, parking, urgences, adresses utiles), prompt système en réglages avancés, délai de réponse (30 à 60 s conseillés) ;
  3. Réglage par annonce, optionnel ;
  4. Notifications push via Catapush, optionnelles.
- Compteurs de l'IA dans ton compte : 0 message traité, 0 réponse IA envoyée, 0 annonce avec IA active.
- **Templates** : nom, ordre d'affichage, description, icône, couleur, contenu avec variables ; « Restaurer les modèles » ; 11 modèles dans ton compte (Bienvenue, Demande de caution, Instructions check-in, penalité, Caution confirmée – Instructions, Instructions checkout, Infos WiFi, Parking, Recommandations, Numéros d'urgence, Remerciement & Avis).
- **Lucky Copilot** : conversation en FR ou EN, photo jointe, dictée, partage ; clé Gemini optionnelle (« GuestLucky fournit déjà une clé Gemini ») ; thème sombre.
- **Clé MCP (IA)** : un serveur MCP (app.guestlucky.io/api/mcp) pour brancher Claude ou ChatGPT, par clé ou par connexion OAuth ; accès selon le rôle, confirmation avant chaque action ; exemples cités : « Liste mes logements », « Crée une mission de ménage vendredi ».
- **Discussion** : messagerie interne, avec recherche et pièces jointes.
- **WhatsApp Voyageurs** (option à 5 € HT/mois par numéro) : ton numéro relié par QR code « comme WhatsApp Web », historique importé, conversation rattachée à la réservation, photos, vocaux, PDF et groupes, rythme d'envoi limité.
- **Lucky Clean** (option à 47 €/mois, 1er mois offert, carte requise) : les prestataires gèrent leurs missions dans WhatsApp (missions du jour, photos de fin de ménage, incidents, récap quotidien, bot IA) ; options premium : voix personnalisée, multi-langues, rapports mensuels aux propriétaires.

### Auto-actions (hors menu)

- **Liste** : total, actives, exécutions totales ; par règle : nom, description, « déclencheur → action », nombre d'exécutions, dernière exécution, date de création ; pages Modifier et Journal.
- **Création en 4 étapes** : informations (nom, statut, description), déclencheur, conditions, actions.
  - Déclencheurs : Nouvelle réservation, Réservation confirmée, Annulation, Réservation modifiée, Relatif au check-in (J-X / J+X), Relatif au checkout (J-X / J+X), Tag ajouté, Tag retiré, Message reçu, À la demande.
  - Conditions, toutes obligatoires (plusieurs logements ou canaux dans une condition = l'un d'eux suffit) : Canal de réservation, Logement, Statut réservation, Tag présent / absent, Nuits, Voyageurs et Prix minimum / maximum, Check-in après / avant le, Pays du voyageur.
  - Actions : Envoyer un message (plateforme), Envoyer un email (à toi, pas au voyageur), Notification Catapush, Ajouter / Retirer un tag, Webhook HTTP, Demander la caution (Stripe).
  - Variables : {prenom\_voyageur}, {nom\_voyageur}, {checkin}, {checkout}, {heure\_checkin}, {heure\_checkout}, {nb\_nuits}, {nb\_voyageurs}, {nom\_logement}, {titre\_annonce}, {adresse\_logement}, {code\_reservation}, {prix}, {channel}, {code\_acces} et ses dates de validité, {lien\_caution}, {montant\_caution}, {lien\_precheckin}, {lien\_livret\_accueil}.
- **Tester** : aperçu « X de tes 30 dernières réservations correspondent » ; bouton « Exécuter une auto-action » sur une fiche réservation, qui part sans vérifier les conditions ; encadré des envois planifiés qui n'ont pas pu partir, avec envoi manuel.
- **Ton compte** : 5 règles actives, 187 exécutions, toutes en « Envoyer un message (plateforme) » : Bienvenue (nouvelle réservation), penalité (jour d'arrivée, 16 h), départ (jour du départ, 8 h), Remerciement et avis (jour du départ, 10 h), Instructions check-in (veille de l'arrivée, 19 h).

### Opérations

- **Incidents** : colonnes #, Annonce, Code, Priorité, Type, Status, Détail, Validation, Date ; filtres statut (Tout, Réglé, Non réglé), logement, type, code résa, date ; types : Rien à déclarer, Extra ménage, Draps à facturer, Produit hors service, Produit cassé, Produit manquant, Plusieurs incidents, Divers, Rapport de visite, Produit à racheter ; priorités Basse, Normal, Urgent ; affectation à un membre.
- **Réclamations** : titre, réservation concernée, priorité, réservataire, description, statut, case « réglée » ; colonnes #, Titre, Code résa, Annonce, Priorité, Détails, Status, Créé le.
- **Avis ménages** : note en 5 niveaux (Extrêmement propre, Très propre, Assez propre, Pas très propre, Pas du tout propre) et commentaire ; colonnes Annonce, Code résa, Auteur, Note, Commentaire, Date.
- **Services** : catalogue (titre, prix, description, type), vues Cartes ou Liste ; demandes des voyageurs (annonce, service, description, code résa, statut) ; Commandes : chiffre d'affaires des services sur 12 mois, top des services, onglets Commandes et Demandes à valider.
- **Stock** : articles par catégorie et par magasin, avec un seuil minimum sous lequel l'article passe « Stock bas » ; catégories (nom) ; magasins (nom, adresse, type : Local commercial, Femme de ménage, Blanchisserie) ; transferts entre magasins ; entrées et sorties avec motif (Réassort fournisseur, Ménage, Casse, Perte, Inventaire, Autre) ; « Affilier stock » depuis une annonce.

### Facturation

- **Facturations prestataire** : missions à payer par membre ; filtres statut, propriétaire, agent, logement, période ; colonnes Status, Code Resa, Annonce, N°, Membre, Tarif, Checkin, Checkout ; export Excel ; « Payer ».
- **Profil légal** : raison sociale, nom commercial, forme juridique, APE, SIRET, régime et numéro de TVA, ville d'immatriculation, capital, adresse, e-mail de facturation, téléphone, site, IBAN, BIC, banque, logo, préfixe et format de numérotation, délai de paiement, pénalités de retard, conditions de paiement, mentions légales.
- **Clients** (créés automatiquement), **Articles** (catalogue, pack d'articles à importer), **Mes factures émises** (« Marquer encaissée »), **Factures reçues**.
- **Facturation électronique** : réception obligatoire dès septembre 2026, émission dès septembre 2027 pour les TPE et PME ; inscription à 27 € (frais unique) via une plateforme agréée.
- **Facturation auto** : une facture mensuelle par propriétaire, sur les réservations dont l'arrivée tombe dans la période (mois précédent par défaut) ; « Calculer l'aperçu ».
- **Paramétrage facturation** : par logement, commission (%), tarif ménage (€), forfait linge, montants déjà TTC ; réglage en masse avec assiette de commission et déductions (forfait ménage, « ménage payé par… », forfait linge).
- **Prélèvements SEPA** : via ton compte Stripe ; mandat signé une fois par le propriétaire ; prélèvement 3 jours après la facture (délai réglable, 14 jours en standard) ; facture « Payée » automatiquement ; contestation possible pendant 8 semaines ; colonnes Propriétaire, Email, Mandat, Compte.
- **Revenus conciergerie** : par période ; colonnes Annonce, Propriétaire, Résas, CA proprio, Net hôte, Taux, Commissions, Ménages, Total.
- Dans Mon profil, « Commission conciergerie par défaut (%) », appliquée à toutes les réservations sauf réglage propre à un propriétaire.

### Pilotage

- **Analyses** : période (mois, trimestre, année), logement, propriétaire ; export PDF ou HTML ; chiffre d'affaires, réservations, taux d'occupation, ADR, RevPAR, séjour moyen, avec évolution ; revenus mensuels, par plateforme, occupation mensuelle, tendance des avis, performance par logement (CA, résas, nuitées, occupation, ADR, RevPAR, avis), carte de chaleur de l'occupation, provenance, arrivées des 14 prochains jours, détail financier (CA brut, payout hôte, commissions OTA, frais de ménage, taxe de séjour, frais de gestion).
- **Calendrier Channel Manager** : 1, 3 ou 6 mois ; couleurs par canal (Airbnb, Booking.com, Expedia, VRBO, Abritel, Direct, Manuel) ; états Bloqué, Arrivées interdites, Départs interdits, Arrivées+Départs interdits ; « Ordre des logements » ; « Nouvelle Réservation ».
- **Market Intelligence** (option) : Insights à 15 €/mois (100 jetons, sans engagement : revenu estimé depuis une adresse, prix du marché sur 12 mois, demande et concurrents, projections investisseur, analyse du règlement de copropriété) ; Performance à 5 € par annonce et par mois (35 jetons : comparaison au marché local, suivi des concurrents, saisonnalité, audit photo par IA) ; données « basées sur plus de 20 millions d'annonces ».

### Compte, notifications, intégrations

- **Profil** : nom, prénoms, e-mail, téléphone, adresse, entreprise, photo, identifiant Catapush, notifications web « sur cet appareil » ; onglets Profil, Mot de passe, Notifications.
- **Notifications** : 9 événements (Réservations, Mission terminée, Réclamation, Incident, Vente de service, Facture émise, Facture traitée, Stock, Notation du voyageur), chacun réglable sur 4 canaux (Email, Catapush, Notifications web, Application).
- **Serrures connectées** : Igloohome (Client ID et Client Secret ; 2 USD par serrure et par mois chez Igloohome après 30 jours d'essai), Nuki (via Nuki Web ; clavier Nuki nécessaire pour les codes voyageurs), TTLock (e-mail et mot de passe du compte TTLock).
- **LuckyCover** : 3 packs revendus aux propriétaires, Cover Dommage (casse) à 65 €/an TTC, Cover Dommage + Ménage à 89 €, Cover Sérénité (casse, perte de revenus, nuisibles) à 109 € ; la conciergerie choisit les packs, fixe sa marge (prix final plafonné à 583,15 € TTC) et active par logement ; le propriétaire souscrit depuis son interface ; assureur Seyna, courtier Phenomen, revente par Bluemore.
- **Affiliation** : 30 % de commission sur les abonnements des filleuls, 10 % de remise pour eux.
- **Équipe** : aucune page accessible (« Comptes » en 403). Les listes de l'équipe montrent 4 rôles cumulables : Manager, Menage, Technicien, Proprietaire.

### Espace voyageur (vu côté voyageur)

Chaque réservation a son espace, à l'adresse app.guestlucky.io/guest-dashboard/ suivie du code de réservation ; c'est aussi là que mène le « Lien de pré-checkin » de la liste. Vu le 26/09/2026 pour un séjour terminé, un séjour en cours et un séjour à venir, sans rien envoyer.

- **Pages** : Accueil, Services, Instructions de la maison, Autour de moi ; langues : français, anglais, allemand, portugais, arabe, espagnol, chinois.
- **Accueil** : « Bienvenue » avec le prénom, code de réservation, logement, dates d'arrivée et de départ, durée ; tuiles « Votre séjour » (Instructions Checkin, Réserver un service, Faire une réclamation, Avis sur le ménage) et « Informations utiles » (Instructions de la maison, Instructions Checkout, Nous contacter, Autour de moi) ; carte OpenStreetMap avec « Ouvrir dans Google Maps ».
- **Avant l'ouverture** : compte à rebours « Votre tableau de bord se débloquera dans » (jours, heures, minutes, secondes) ; les tuiles portent « Verrouillé ».
- **Caution** : « Caution à déposer pour débloquer votre livret » ; instructions, adresse exacte et codes d'accès restent verrouillés jusqu'au paiement ; boutons « Payer maintenant » et « Déposer la caution » vers une page de paiement, non ouverte ici pour ne créer aucune tentative de paiement.
- **Après le séjour** : « Votre séjour est terminé » ; les informations pratiques ne sont plus accessibles, seul le contact de l'hôte reste ; la page Services reste ouverte.
- **Réclamation** : 13 motifs (Problème sur le ménage, Check-in difficile, Pas d'internet, Pas de draps, Draps sales, Pas d'eau chaude, Machine à café en panne, TV inutilisable, Fuite d'eau légère, Dégât des eaux, Problème pour entrer ou sortir, Nuisance sonore, Autre) et une description.
- **Avis sur le ménage** : note en 5 niveaux, question « Souhaitez-vous que la personne qui a fait le ménage repasse ? », commentaire.
- **Instructions de la maison** : visionneuse de blocs (dans ton compte : Instructions Checkin, Manuel Chauffage, Poubelles, WiFi, Nous contacter, Instructions Checkout).
- **Autour de moi** : les bons plans de l'hôte (« Une sélection d'adresses testées et recommandées par votre hôte »).
- **Pas vus** : aucun formulaire de pré-check-in n'est apparu, alors que toutes tes annonces l'autorisent ; aucun service n'est configuré, donc la commande en ligne n'a pas pu être vue.

### Ce que disent les aides intégrées

Les textes du bouton « Aide » de 55 pages ajoutent ces règles de fonctionnement ; les tutoriels vidéo n'ont pas été visionnés.

- **Réservations** : statuts Confirmée et Annulée, plus un état « À venir, En cours, Terminée » selon la date ; chaque nouvelle réservation crée une mission de ménage le jour du départ ; les séjours iCal arrivent sans nom de voyageur. Une réservation manuelle reçoit un code « MN… », n'envoie aucun message automatique par défaut et ne génère pas de lien de paiement Stripe.
- **Modifier une réservation** : onglets Voyageur, Séjour, Financier, Hébergement ; réglage « Pré-checkin automatique » (autoriser ou refuser) par réservation ; source et identifiant Channel Manager. **Contrôle & Saisie** : montant TTC, ménage, commission de la conciergerie, taxe de séjour et « Total reversé proprio » calculé. L'onglet Communication de la fiche affiche la conversation avec une zone de réponse.
- **Missions** : 3 origines (automatique au départ, récurrente, manuelle) ; statuts À faire, En cours, Terminée, Non assignée ; chaque mission terminée passe en facturation prestataire le mois suivant.
- **Annonces** : 3 modes de synchronisation (local, iCal, Channel Manager) ; nombre d'annonces limité par l'abonnement ; changer de mode demande de prévenir l'équipe GuestLucky ; le livret a son propre bouton d'enregistrement.
- **Messagerie** : les réponses repartent sur le bon canal ; les anciennes conversations sont anonymisées au bout d'un certain délai (RGPD) ; un nouveau canal met 24 à 48 h à remonter ses conversations. Modèles par défaut installables en un clic.
- **Auto-actions** : interrupteur de pause sur chaque règle ; décalage en jours (négatif = avant) et heure d'envoi de 0 à 23 h, à l'heure du logement ; plusieurs actions par règle, chacune avec un délai en minutes ; webhook en POST ou GET ; une action ne peut pas viser un seul logement. Le journal liste chaque passage (« En cours », puis le résultat, à la seconde près).
- **Réclamations** : litiges avec un voyageur ou un propriétaire ; statuts Ouverte, En cours, Résolue, Fermée ; priorités Basse, Normal, Urgent.
- **Avis ménages** : laissés par le prestataire à la fin de sa mission et par le voyageur après son arrivée ; internes, sans effet automatique sur la paie.
- **Incidents** : statuts Ouvert, En cours, Résolu, Fermé dans l'aide ; le propriétaire est prévenu automatiquement à chaque incident, au titre de la loi Hoguet ; un incident peut être facturé.
- **Services** : le voyageur commande depuis son espace et paie par Stripe (obligatoire) ; demandes En attente, Acceptée ou Refusée, avec e-mail au voyageur ; commandes Réglée ou En attente ; 0 % de commission GuestLucky ; nombre de services limité en Basic.
- **Stock** : les ménages enregistrent automatiquement des sorties ; un transfert crée l'article dans le magasin d'arrivée s'il n'existe pas ; impossible de sortir plus que le stock.
- **Facturation** : paie des prestataires en 3 statuts (Non facturée, Facturée non payée, Payée) ; profil légal avec SIRET vérifié en temps réel auprès de l'INSEE, complété à 100 % avant toute facture ; factures au format Factur-X, 6 statuts (Brouillon, Émise, Envoyée, Payée, Annulée, Avoir émis), numérotation sans trou ; clients importés depuis les propriétaires ou ajoutés (entreprise ou particulier) ; articles avec prix HT, TVA de 0 à 20 %, unité, montant fixe ou en %. La facturation automatique reprend loyers, commission, ménage, taxe de séjour et incidents, et exclut ce qui est déjà facturé. Commission = (net hôte − forfait ménage) × taux, comptée à la date d'arrivée.
- **Calendrier Channel Manager** : chaque case montre le prix de la nuit et le séjour minimum ; « Gérer les dates » change prix, séjours minimum et maximum, restrictions et blocages, synchronisés vers tous les canaux.
- **Clé MCP** : une clé par membre, limitée à son rôle ; côté Claude, chaque outil se règle sur « Toujours autoriser », « Nécessite une approbation » ou « Bloqué ».
- **IA voyageurs** : coût annoncé de 2 à 5 € par mois et par logement actif avec OpenAI ; quota gratuit chez Gemini (environ 1 000 à 2 000 messages par mois).
- **Mon profil** : un mode « Beds24 / API » pour ceux qui ont leur propre compte Beds24. La page « Comptes » regroupe propriétaires et membres d'équipe.
- **Autres écrans ouverts** : options premium de Lucky Clean (voix personnalisée, multi-langues, rapports mensuels aux propriétaires, modèles sur mesure) ; personnalisation du tableau de bord (12 blocs, ordre et couleur, enregistrement explicite) ; interface en français, anglais, allemand et portugais, affichage liste ou grille.

### Vu avec le compte admin

Le compte admin ouvre les pages refusées au Manager et montre des réglages que le Manager ne voit pas. Rien n'y a été enregistré.

- **Comptes** : 3 onglets, Propriétaires, Membres équipe et Prospects. Un propriétaire se crée avec nom, prénoms, e-mail, téléphone, adresse et mot de passe, avec un e-mail d'accueil au choix ; sa fiche ajoute clés Stripe, client Zoho, rôles, taux de commission propre et forfait consommables par mois. Actions : factures, réservations, dépôt de facture (fichier, détail, montants de commission, de ménage et autres), création du client Zoho, connexion à sa place, suppression.
- **Membres d'équipe** : compteur « 6 / Illimité » ; rôles cumulables Ménage, Technicien, Manager, Propriétaire ; visibilité du calendrier (« uniquement mon calendrier » ou « toutes les missions disponibles ») ; statut de travail (Salarié, Indépendant, Entreprise) ; nom, téléphone et e-mail du voyageur visibles au choix ; annonces et magasins accessibles ; connexion à la place du membre. D'après l'aide, le Manager a un accès large, sans création de comptes ni abonnement.
- **Prospects** : mini CRM ; nom, prénoms, e-mail, adresse personnelle, adresse du logement, téléphone, entreprise, nombre de pièces, code postal, ville, description ; statuts Nouveau, Contacté, À rappeler, Sans suite, Converti.
- **Connexion channels** : toujours avec le compte propriétaire des annonces, jamais en co-hôte. Airbnb se connecte par autorisation directe, avec plusieurs comptes possibles, puis choix des annonces à piloter. Booking.com passe par une demande (nom de la propriété, Hotel ID), puis par la connexion à « ChannelSync » dans l'extranet, active sous 24 à 48 h. Chaque logement reçoit un Property ID et un Room ID ; une annonce s'importe ou se raccorde à une annonce existante. Un coefficient de ×1,155 par défaut majore les prix envoyés pour compenser la commission des plateformes. « Nouvelle annonce » mène ici, et l'abonnement plafonne le nombre d'annonces.
- **Revenue Management** : prix de base par saison (nom, dates, prix par nuit, nuits minimum, couleur) et simulation sur 12 mois, puis « Appliquer au calendrier » et « Publier sur le channel manager ». Règles dynamiques de 8 types (saisonnier, last minute, early bird, durée de séjour, jour de la semaine, événement, boost d'occupation, comble-trou) : conditions, ajustement en %, en € ou en prix absolu, prix plancher et plafond, priorité, pause ; publication sur les OTA seulement après simulation.
- **Avis clients** : avis Airbnb, Booking.com et Vrbo réunis (note moyenne, avis sans réponse, notes par catégorie Airbnb, filtres) ; la réponse se fait sur la plateforme ; seuls les avis postérieurs à la connexion remontent.
- **Importation** : annonces et membres par fichier Excel, avec modèle fourni ; les propriétaires doivent exister avant ; les annonces importées sont en mode local.
- **Conformité** : « État des risques », un rapport Géorisques par logement, présenté comme obligatoire et valable 6 mois, avec la mention à reprendre dans les annonces. « Mode gouvernance propriétaire », désactivé : calendrier piloté par le propriétaire, journal horodaté exportable en PDF, rapport mensuel et incidents à valider par lui, équipe en lecture seule ou en « modifications sur demande ».
- **Relevé Airbnb** : import du CSV des transactions Airbnb ; comparaison du brut, des frais Airbnb, du ménage et du versement ; correction au choix, sans jamais toucher aux dates ni au statut.
- **Cautions** : « empreintes bancaires » Stripe, états Valides, Expirées et Débitées ; contrôle chaque nuit ; débit depuis la réservation ; l'empreinte peut être sur le Stripe du propriétaire.
- **Services** : création avec titre, prix, paiement Stripe, externe ou manuel, lien externe, validation manuelle, commande jusqu'à X heures avant l'arrivée, heure limite le jour d'arrivée, description, message et procédure après achat, annonces liées.
- **IA voyageurs** : active sur Gemini, 8 configurations par annonce, délai de 60 à 80 secondes. Formulaire : réponses automatiques (sinon simples suggestions), instructions, prompt système, modèle pré-rempli, mots-clés exclus, délai, créativité, fournisseur, modèle, longueur maximale.
- **Booking Engine** : 5 onglets (image de marque, logements, encaissement, intégration, tarifs et disponibilités) ; marque, police, logo, 8 couleurs, CGV, politique d'annulation, expéditeur des e-mails ; encaissement sur un seul compte Stripe ou sur celui de chaque propriétaire, à défaut sur le compte GuestLucky ; plugin WordPress (5 shortcodes), iframes, lien direct ; tarifs directs jamais écrasés par la synchronisation ; site WordPress clé en main à 497 €, livré en 2 semaines.
- **Paramétrage facturation** : taux de commission et tarif ménage pour tous les logements ; assiette de la commission (versement hôte moins le forfait ménage, ou moins le ménage payé par le voyageur, et en option le forfait linge) ; par logement, commission, tarif ménage, forfait linge et case « montants déjà TTC » (split Airbnb).
- **Profil** : rôle « Client » ; quotas d'annonces, de services et de membres ; plusieurs identifiants Catapush ; notifications web par appareil ; entreprise ; clés Stripe ; taux de commission par défaut. Onglets Zoho (Client ID, Client Secret, Organization ID), Channel Manager (« Synchroniser tout », « Sync Pricing ») et Mode de gestion.
- **Facturation de l'abonnement** : cartes enregistrées, transactions (carte, date, statut, montant), accès au portail Stripe.
- **Autres** : PriceLabs (e-mail du compte, clé API facultative, journal des échanges) ; annuaire de la facturation électronique, consultable par SIREN (Iopole).

## Vérification des 59 fonctionnalités (étape 2)

L'app confirme 44 des 59 fonctionnalités annoncées, dont 6 vues seulement avec le compte admin ; 7 n'y ont pas été trouvées et passent « À vérifier ». La colonne Statut de l'inventaire est mise à jour en conséquence.

| ID | Fonctionnalité | Ce que montre l'app |
| --- | --- | --- |
| M01 | Channel Manager | Calendrier multi-canaux ; méthode « Channel Manager – API » ; onglet Channel Manager aux champs Beds24 |
| M02 | Synchronisation iCal | Méthode « Standard – ICS », export et import de calendrier, lien iCal Abritel ; les séjours iCal remontent sans prix |
| M03 | Calendrier multi-canaux | Calendrier Channel Manager sur 1, 3 ou 6 mois, par canal |
| M04 | Liste des réservations | Liste filtrable et fiche en 6 onglets |
| M05 | Réservation directe | Module Booking Engine : réservations directes ; pour l'admin, réglages en 5 onglets (image de marque, logements, encaissement, intégration, tarifs directs), plugin WordPress, iframes et site clé en main à 497 € ; pour le Manager, réglages redirigés vers la page Abonnement |
| M06 | Règles de tarification | Onglet Channel Manager de l'annonce : prix de base, remises de 2 à 28 nuits, Early Bird, Last Minute, séjours minimum et maximum ; pour l'admin, prix de base par saison et règles dynamiques de 8 types, avec prix plancher et plafond |
| M07 | Revenue management | Revenue Management (menu admin) : saisons, règles, simulation sur 12 mois puis publication sur les OTA ; PriceLabs branchable (e-mail, clé API facultative, journal) ; « Activez le pricing dynamique » mène à l'offre Market Intelligence |
| M08 | Analyse de la concurrence | Market Intelligence « Performance », 5 € par annonce et par mois |
| M09 | Multi-langues | Langue par défaut de l'annonce en 5 langues (FR, EN, ES, PT, DE) ; Copilot en FR ou EN |
| M10 | Messagerie IA voyageurs | Paramètres IA : clé OpenAI ou Gemini ; compte admin : IA active sur Gemini pour les 8 annonces, 32 réponses envoyées, puis bandeau « ne répond plus » après une erreur Gemini le 22/09/2026 ; le Manager ne voit aucune configuration |
| M11 | Réglage du ton de l'IA | Instructions principales, prompt système, réglage par annonce |
| M12 | Mots interdits et escalade | « Mots-clés exclus » : l'IA ne répond pas à un message qui en contient et le laisse au gestionnaire ; notification « Échec IA » |
| M13 | Lucky Copilot | Page Copilot sur Gemini ; en plus, une Clé MCP pour Claude et ChatGPT |
| M14 | Mode Tranquille | Non trouvé dans l'app |
| M15 | Auto-actions | 10 déclencheurs, 9 conditions, 6 actions ; dans le menu Automatisations de l'admin, hors menu pour le Manager |
| M16 | Templates voyageurs | 11 modèles avec variables |
| M17 | WhatsApp Conciergerie | Non trouvé : WhatsApp Voyageurs et Lucky Clean existent, pas de pilotage du compte par WhatsApp |
| M18 | Messagerie unifiée | Boîte de réception des plateformes ; WhatsApp en option |
| M19 | Livret d'accueil | Éditeur de blocs ; déverrouillage à J-X et à heure fixe ; verrouillage lié à la caution, vu côté voyageur |
| M20 | Pré-check-in | Le « Lien de pré-checkin » ouvre l'espace voyageur ; autorisé ou refusé par annonce et par réservation ; le comparatif des plans annonce un « formulaire + photos ID », aucun formulaire vu |
| M21 | Services additionnels | Catalogue, demandes, commandes ; création (admin) : titre, prix, paiement Stripe, externe ou manuel, validation manuelle, délai de commande, textes après achat, annonces liées |
| M22 | Caution | Page Cautions : « empreintes bancaires » Stripe, états Valides, Expirées et Débitées, débit depuis la réservation ; montant par annonce ; action « Demander la caution (Stripe) » ; côté voyageur, livret et adresse exacte verrouillés jusqu'au dépôt |
| M23 | Demandes d'avis ciblées | Une auto-action de demande d'avis ; aucune vérification par l'IA vue |
| M24 | Annonces | Fiche en 9 onglets ; « Nouvelle annonce » passe par Connexion channels (import depuis le Channel Manager) ou par un import Excel ; nombre limité par l'abonnement (8 sur 8) |
| M25 | Missions de ménage | Liste, calendrier, récurrences, types et statuts |
| M26 | Lucky Clean | Page d'offre, non activée, 47 €/mois ; l'aide des membres d'équipe appelle aussi « Lucky Clean » l'application mobile des ménages |
| M27 | Affectation géolocalisée | Non trouvée : affectation à la main ou prestataires dédiés par annonce |
| M28 | App prestataires (PWA) | Non vue côté prestataire |
| M29 | Incidents | 10 types, 3 priorités, 2 statuts, validation, affectation |
| M30 | Serrures connectées | Igloohome, Nuki, TTLock ; Master Lock absent |
| M31 | Stock | Articles, catégories, magasins, transferts, entrées et sorties |
| M32 | Équipe et permissions | Comptes > Membres équipe (admin) : rôles cumulables Ménage, Technicien, Manager ; annonces et magasins accessibles ; visibilité du calendrier ; statut de travail ; coordonnées du voyageur visibles au choix ; connexion à la place du membre |
| M33 | Paiements Stripe | Cautions et prélèvements SEPA via Stripe ; clés Stripe à renseigner |
| M34 | Facturation électronique | Page d'inscription (27 €, plateforme agréée) ; « Bientôt » sur la page Abonnement ; annuaire officiel consultable par SIREN (Iopole) |
| M35 | Facturation des missions et commissions | Facturations prestataire, facturation auto, paramétrage par logement |
| M36 | Revenus de la conciergerie | Tableau par annonce et par propriétaire |
| M37 | Exports comptables | Export Excel (prestataires) et PDF (analyses) ; « exports LMNP » cités ; FEC, Sage, Cegid, Pennylane non trouvés |
| M38 | Taxe de séjour | Montant par réservation, total « à reverser » ; déclaration non vue |
| M39 | Cash-flow par logement | Non trouvé |
| M40 | Gestion des propriétaires | Comptes > Propriétaires (admin) : fiche, factures, réservations, dépôt de facture, client Zoho, connexion à sa place ; taux de commission propre, forfait consommables, clés Stripe ; propriétaire obligatoire sur l'annonce |
| M41 | Interface propriétaire | Décrite par l'aide : réservations, factures et chiffre d'affaires, incidents, rapports de gouvernance, LuckyCover ; l'admin peut s'y connecter à la place du propriétaire (non fait) |
| M42 | Arrivée d'un nouveau mandant | Prospects (mini CRM, 5 statuts), puis création du propriétaire avec e-mail d'accueil |
| M43 | Délégation à un gestionnaire | Non trouvée |
| M44 | Tableau de bord | Très complet (voir modules en détail) |
| M45 | Statistiques et rapports | Page Analyses, export PDF |
| M46 | Conformité loi Hoguet | Mode gouvernance propriétaire (menu Conformité) : le propriétaire pilote son calendrier, valide un rapport mensuel et les incidents ; désactivé dans ton compte ; pas de registre de carte G |
| M47 | Journal d'audit | Journal de gouvernance horodaté et exportable en PDF, annoncé par le mode gouvernance (désactivé, donc non vu) ; journal des auto-actions |
| M48 | RGPD voyageurs | Non trouvé |
| M49 | Sauvegardes | Invisible depuis l'app |
| M50 | Export complet | Non trouvé |
| M51 | Module gouvernance | Page « Mode Gouvernance Propriétaire » : équipe en lecture seule ou modifications soumises au propriétaire, rapport mensuel, validation des incidents ; le menu Conformité ajoute l'« État des risques » (Géorisques) |
| M52 | Inscription et connexion | Déjà observée à l'étape 1 |
| M53 | Gestion de l'abonnement | Page Abonnement : plan Pro pour l'admin, « Basic » affiché au Manager ; Facturation : cartes, transactions, portail Stripe (erreur 500 pour le Manager) ; pas de résiliation vue |
| M54 | Réglages des notifications | 9 événements sur 4 canaux |
| M55 | Support intégré | Bouton « Aide » sur chaque page, tutoriels, lien Support |
| M56 | Migration et démarrage | Liste « Bien démarrer » en 8 étapes ; import Excel des annonces et des membres, avec fichiers modèles |
| M57 | App GuestLucky Team | Non testée ; notifications par Catapush ou par le navigateur |
| M58 | App mobile gestionnaire | Non trouvée ; l'app web propose seulement de s'installer sur l'écran d'accueil |
| M59 | Assurance LuckyCover | Page d'activation, 3 packs de 65 à 109 €/an TTC, assureur Seyna |

Bilan : 44 observées, 5 seulement documentées, 1 contradictoire, 7 à vérifier, 2 pas encore disponibles.

L'app montre aussi des fonctions que le site ne cite pas ; elles sont numérotées pour le futur tableau MASTER :

- N01 WhatsApp Voyageurs (ton numéro WhatsApp relié à GuestLucky)
- N02 Discussion, la messagerie interne
- N03 Réclamations
- N04 Avis ménages
- N05 Missions récurrentes
- N06 Idées de visite et Bons plans
- N07 Clé MCP, pour piloter le compte depuis Claude ou ChatGPT
- N08 Market Intelligence
- N09 Prélèvements SEPA
- N10 Profil légal, clients et articles de facturation
- N11 Factures reçues
- N12 Tags sur les réservations
- N13 Affiliation
- N14 Tableau de bord personnalisable
- N15 Prospects, un mini CRM (compte admin)
- N16 Relevé Airbnb, le rapprochement du CSV des transactions (compte admin)
- N17 Avis clients des plateformes (compte admin)
- N18 État des risques Géorisques par logement (compte admin)
- N19 Site de réservation WordPress clé en main, à 497 € (compte admin)

## Inventaire des fonctionnalités annoncées

Le site annonce 59 fonctionnalités en 10 domaines ; après l'étape 2, 44 sont observées dans l'app (détail dans « Vérification des 59 fonctionnalités »).

La colonne « Dépendance externe » signale ce qui ne dépend pas seulement du code : c'est l'information clé pour F&T. Les sources sont des libellés courts, détaillés dans la section Sources.

### Canaux et distribution

| ID | Fonctionnalité | Ce que GuestLucky annonce | Plan annoncé | Dépendance externe | Sources | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| M01 | Channel Manager | Synchronise Airbnb, Booking, Abritel, Vrbo et Direct en moins de 2 s (réservations, prix, disponibilités) ; zéro double réservation ; connexion OAuth ou API en 5 min | Pro (Tarifs) ; « Inclus dès le Gratuit » (Accueil, Fonctionnalités) | Plateformes ; prestataire d'infrastructure non nommé | Accueil, Fonctionnalités, Tarifs, FAQ, Confidentialité | Observé |
| M02 | Synchronisation iCal / ICS | Calendriers reliés par lien iCal : cocher Airbnb ou Booking dans l'annonce, coller l'URL | Premium | Plateformes (iCal) | Tarifs, Aide | Observé |
| M03 | Calendrier multi-canaux | Calendrier par logement avec prix, durées minimum et réservations Airbnb et Booking | Pro | — | Fonctionnalités (capture), Tarifs | Observé |
| M04 | Liste des réservations | Canal, voyageur, logement, statut, dates, prix, paiement | Non précisé | — | Fonctionnalités (capture) | Observé |
| M05 | Réservation directe (Booking Engine) | Site à ton image sans commission, via Booking In Shine, synchronisé avec le Channel Manager | Pro (Tarifs) ; add-on payant (Fonctionnalités, FAQ) | Booking In Shine | Fonctionnalités, Tarifs, FAQ | Observé |
| M06 | Règles de tarification | Prix par saison, durée et canal ; réductions long séjour, dernière minute, réservation anticipée | Premium | — | Fonctionnalités, Tarifs | Observé |
| M07 | Revenue management | Prix dynamiques selon la demande, les événements et le marché | Partenaire | PriceLabs | Fonctionnalités | Observé |
| M08 | Analyse de la concurrence | Zone, prix plancher et plafond, suggestions quotidiennes validées en 1 clic (« module Marketing ») | Option, environ 5 €/logement/mois | Non précisé | Tarifs, Blog Tranquille | Observé |
| M09 | Multi-langues | Annonces traduites, messages localisés, livrets ; FR, EN, ES, IT, DE, NL (PT au lieu de NL selon le blog) | Premium | — | Fonctionnalités, Blog IA | Observé |

### IA et automatisation

| ID | Fonctionnalité | Ce que GuestLucky annonce | Plan annoncé | Dépendance externe | Sources | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| M10 | Messagerie IA voyageurs | Réponses 24/7 en 6 langues ; 3 modes : validation manuelle, auto avec filtres, 100 % auto ; reprise en main possible | Pro | Fournisseur d'IA non nommé ; plateformes | Fonctionnalités, FAQ, Blog IA | Observé |
| M11 | Réglage du ton de l'IA | Tu ou vous, registre, longueur, expressions à utiliser ou bannir ; apprentissage sur 2 à 5 exemples selon la source | Pro | — | FAQ, Blog IA | Observé |
| M12 | Mots interdits et escalade | Mots-clés sensibles : envoi bloqué, alerte push, WhatsApp ou e-mail, résumé et réponse proposée | Pro | — | Fonctionnalités, Blog IA | Observé |
| M13 | Lucky Copilot | Assistant du gestionnaire qui agit dans le compte : annonce, prix, incident, export, ménage, auto-action ; sur WhatsApp selon la FAQ, pas encore selon le blog | Pro | Fournisseur d'IA non nommé | Fonctionnalités, FAQ, Tarifs, Blog Tranquille | Observé |
| M14 | Mode Tranquille | Bascule dans les réglages : autopilote ; seules les alertes critiques remontent (réservation VIP, avis 1-2 étoiles, incident critique) | Pro | — | Accueil, Blog Tranquille | À vérifier |
| M15 | Auto-actions | Actions selon la plateforme et le moment du séjour (code Wi-Fi, avis, relance de paiement, upsells) ; 10 modèles standards ; illimitées | Premium | — | Fonctionnalités (capture), Tarifs, Blog Tranquille | Observé |
| M16 | Templates voyageurs | Modèles illimités avec variables : prénom, adresse, code | « Inclus dès le Gratuit » | — | Fonctionnalités | Observé |
| M17 | WhatsApp Conciergerie | Piloter le compte depuis WhatsApp en langage naturel | Non précisé | WhatsApp | Blog Tranquille | Pas encore disponible |

### Voyageurs

| ID | Fonctionnalité | Ce que GuestLucky annonce | Plan annoncé | Dépendance externe | Sources | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| M18 | Messagerie unifiée | Conversations Airbnb et Booking au même endroit ; WhatsApp cité comme canal | Non précisé | Plateformes, WhatsApp | Fonctionnalités (capture), Blog IA | Observé |
| M19 | Livret d'accueil interactif | Page voyageur : Wi-Fi, parking, restos, balades, check-in ; envoi automatique J-1 ; 3 langues (Accueil) ou 6 (Tarifs) | Premium | — | Accueil, Fonctionnalités, Tarifs | Observé |
| M20 | Pré-check-in | Lien envoyé à la confirmation : infos d'arrivée, règles, services, demandes spéciales, avis | Non précisé | — | Aide | Observé |
| M21 | Services additionnels et upsells | Départ tardif, ménage en cours de séjour, panier, transferts, kit bébé ; payés via Stripe, 0 % de commission ; créés dans chaque annonce | Premium | Stripe | Fonctionnalités, Aide, Blog IA | Observé |
| M22 | Caution | Encaissée sur le Stripe du gestionnaire, reçu automatique ; empreinte ou débit : non précisé | Premium | Stripe | Accueil, Tarifs, communauté Skool | Observé |
| M23 | Demandes d'avis ciblées | L'IA vérifie que le séjour s'est bien passé avant de demander un avis | Pro | Plateformes | Fonctionnalités | Documenté |

### Opérations terrain

| ID | Fonctionnalité | Ce que GuestLucky annonce | Plan annoncé | Dépendance externe | Sources | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| M24 | Annonces (logements) | « Annonces » > « Ajouter une annonce » : propriétaire, type de bien, services, facturation, accès, ménage ; logement archivé non facturé | Tous plans | — | Aide, FAQ | Observé |
| M25 | Missions de ménage | Liste des missions (logement, statut, prestataire, dates) ; création après check-out via « Tâches » ; planning, repos, remplacements | Non précisé | — | Fonctionnalités (capture), Aide, ancienne page Propriétaires | Observé |
| M26 | Lucky Clean (ménage WhatsApp) | Mission envoyée sur WhatsApp, check-list, photos avant/après, validation en 1 geste, paiement calculé (m² + temps), facture mensuelle, alerte de dépassement | Pro (Accueil, Fonctionnalités, FAQ) ; option sur devis (Tarifs) | WhatsApp, Stripe | Accueil, Fonctionnalités, FAQ, Tarifs | Observé |
| M27 | Affectation géolocalisée | Mission confiée au prestataire disponible le plus proche ; optimisation des tournées | Pro | — | Fonctionnalités | À vérifier |
| M28 | App prestataires (PWA) | Mission, check-list et photos depuis le téléphone, sans installation | Pro | — | Fonctionnalités | Documenté |
| M29 | Incidents | Photo + description, ticket, validation de l'intervention, historique par logement | Premium | — | Fonctionnalités, Aide | Observé |
| M30 | Serrures connectées | Code unique par séjour, envoyé J-1, désactivé au départ ; Igloohome, Nuki, Master Lock | Pro pour Igloohome (Tarifs) ; add-on (Fonctionnalités) | Fabricants de serrures | Fonctionnalités, Tarifs | Observé |
| M31 | Stock linge et consommables | Inventaire par logement, seuil d'alerte, commande ; mode automatique (local central) ou manuel (équipe) ; blanchisserie | Premium | — | Fonctionnalités, Tarifs, Aide | Observé |
| M32 | Équipe et permissions | « Équipe » > « Ajouter un membre d'équipe » (nom, rôle, contact) ; permissions ; missions choisies ou attribuées ; équipes spécialisées ; illimité | Premium | — | Aide, Tarifs | Observé |

### Argent et comptabilité

| ID | Fonctionnalité | Ce que GuestLucky annonce | Plan annoncé | Dépendance externe | Sources | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| M33 | Paiements Stripe | Paiements voyageurs, cautions et services versés au Stripe du gestionnaire ; comptes séparés par mandant | Tous plans | Stripe | Fonctionnalités, Pour qui | Observé |
| M34 | Facturation électronique 2026 | PDF certifié, envoi au voyageur, archivage 10 ans, dépôt sur Chorus Pro | Premium et Pro | Chorus Pro | Accueil, Fonctionnalités, FAQ | Observé |
| M35 | Facturation des missions et commissions | Calcul des commissions, factures aux propriétaires, missions « facturées », suivi des paiements | Non précisé | — | Aide, ancienne page Propriétaires | Observé |
| M36 | Revenus de la conciergerie | Commissions, ménages refacturés, projection du mois | Non précisé | — | Fonctionnalités (capture) | Observé |
| M37 | Exports comptables | FEC, FNE, Sage, Cegid, Pennylane, QuickBooks, CSV personnalisé | Premium | Logiciels comptables | Fonctionnalités, Pour qui | À vérifier |
| M38 | Taxe de séjour | Calcul par commune, collecte auprès du voyageur, déclaration prête à déposer | Premium | Portails des communes | Fonctionnalités | Observé |
| M39 | Cash-flow par logement | Résultat net par logement : CA − loyer − charges − ménage | Non précisé | — | Pour qui | À vérifier |

### Propriétaires

| ID | Fonctionnalité | Ce que GuestLucky annonce | Plan annoncé | Dépendance externe | Sources | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| M40 | Gestion des propriétaires | « Propriétaires » > « Ajouter un propriétaire » ; e-mail d'accès envoyé en option | Non précisé | — | Aide | Observé |
| M41 | Interface propriétaire | Réservations en direct, revenus, relevés mensuels automatiques, factures | Pro | — | Fonctionnalités, FAQ, Pour qui | Documenté |
| M42 | Arrivée d'un nouveau mandant | En 20 min : annonces dupliquées, compte Stripe séparé, signature électronique, contrats | Non précisé | Outil de signature non nommé | Pour qui, FAQ | Observé |
| M43 | Délégation à un gestionnaire | Un investisseur confie des biens à un gestionnaire en 1 clic | Non précisé | — | Pour qui | Documenté |

### Pilotage

| ID | Fonctionnalité | Ce que GuestLucky annonce | Plan annoncé | Dépendance externe | Sources | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| M44 | Tableau de bord | Arrivées, départs, voyageurs sur place, cautions, réservations du jour | Non précisé | — | Fonctionnalités (capture) | Observé |
| M45 | Statistiques et rapports | RevPAR, ADR, taux d'occupation par canal, logement, saison ; rapports d'équipe ; exports CSV ou PDF | Premium | — | Fonctionnalités, Tarifs, Aide | Observé |

### Conformité et sécurité

| ID | Fonctionnalité | Ce que GuestLucky annonce | Plan annoncé | Dépendance externe | Sources | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| M46 | Conformité loi Hoguet | Registre des opérations automatique, comptabilité séparée par mandant, contrats, archivage 10 ans | Pro | — | Fonctionnalités, FAQ, Contact | Observé |
| M47 | Journal d'audit | Qui a modifié quoi, quand, depuis quelle adresse IP | Pro | — | Fonctionnalités | À vérifier |
| M48 | RGPD voyageurs | Export ou suppression d'un voyageur en 1 clic | Tous plans | — | Fonctionnalités | À vérifier |
| M49 | Sauvegardes | Quotidiennes, conservées 30 jours, restauration possible | Tous plans | Hébergeur (PlanetHoster) | Fonctionnalités, FAQ | Documenté |
| M50 | Export complet | Réservations, voyageurs, annonces, comptabilité, à tout moment | Tous plans | — | Fonctionnalités, FAQ | À vérifier |
| M51 | Module gouvernance | Cité dans la description du service, décrit nulle part | Non précisé | — | CGU | Observé |

### Compte et support

| ID | Fonctionnalité | Ce que GuestLucky annonce | Plan annoncé | Dépendance externe | Sources | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| M52 | Inscription et connexion | Formulaire de 8 champs, connexion e-mail + mot de passe, case anti-robot, « Rester connecté 30 jours », Google, Apple, mot de passe oublié | Tous | Google, Apple | Pages de connexion | Observé |
| M53 | Gestion de l'abonnement | « Paramètres » ou « Mon Compte » > « Modifier l'abonnement » ; résiliation en fin de période ; mensuel ou annuel | Tous | Stripe | Aide, CGU, FAQ | Observé |
| M54 | Réglages des notifications | « Paramètres » > « Notifications » : alertes e-mail ou application (source de 2025) | Non précisé | — | Aide | Observé |
| M55 | Support intégré | Bouton « ? » dans l'app, plus WhatsApp et e-mail | Tous | — | FAQ, Contact | Observé |
| M56 | Migration et démarrage | Migration gratuite en 48 h ; paramétrage offert de 30 min ; onboarding complet à 47 € | Premium et Pro | — | FAQ, CGU | Observé |

### Mobile et options

| ID | Fonctionnalité | Ce que GuestLucky annonce | Plan annoncé | Dépendance externe | Sources | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| M57 | App GuestLucky Team | Missions disponibles et acceptation, notifications, planning, photos, incidents, factures ; Android « en cours » selon la FAQ, pourtant publié | Non précisé | App Store, Google Play | FAQ, fiches des stores | Contradictoire |
| M58 | App mobile gestionnaire | Annoncée « en cours de déploiement courant 2026 » | Non précisé | — | FAQ | Pas encore disponible |
| M59 | Assurance Lucky Cover | Dommages, annulations de dernière minute, perte de revenus, via Meetch | Option | Meetch | Fonctionnalités, Tarifs | Observé |

## Plans et abonnements

Le site affiche trois plans facturés par logement actif et par mois ; l'app en montre un quatrième, gratuit, appelé « Basic ».

| Élément | Premium | Pro | Personnalisé |
| --- | --- | --- | --- |
| Prix HT par logement et par mois | 5,99 € | 14,99 € (14,90 € dans les CGU) | Sur devis |
| Cible | Gérer sans Channel Manager | Tout inclus | Plus de 50 logements, multi-équipes |
| Synchronisation | iCal / ICS | Channel Manager temps réel : Airbnb, Booking, Abritel, Vrbo | Comme Pro |
| IA | Non | IA voyageurs en 6 langues, Lucky Copilot | Comme Pro |
| Réservation directe | Non mentionnée | Booking Engine | Comme Pro |
| Serrures connectées | Non mentionnées | Igloohome | Comme Pro |
| Équipe, services, cautions | Illimités | Illimités | Sans limite |
| Livret d'accueil | Oui | Oui | Oui |
| Facturation électronique 2026 | Oui (Accueil, Fonctionnalités) | Oui | Oui |
| Support | 24h/24, 7j/7, réponse dans la journée | Idem, « prioritaire » selon la FAQ | Dédié sous 12 h, account manager |
| Paramétrage | Session offerte de 30 min | Session offerte de 30 min | Clé en main par l'équipe |

Autres règles annoncées :

- Seuls les logements actifs sont facturés ; un logement archivé ne l'est pas.
- Sans engagement ; résiliation depuis le compte, avec effet en fin de période.
- Paiement annuel : « −20 % », « jusqu'à 2 mois offerts » ou « 149 €/an » pour le Pro, selon la page.
- Aucun remboursement selon les CGU ; remboursement intégral sous 30 jours selon la page Tarifs en anglais.
- Prix gelé 12 mois.
- Réduction permanente de 20 % sur le Pro pour la communauté Le Sous-Loueur.

**Plan « Gratuit »** : cité par l'accueil et Fonctionnalités (« Inclus dès le Gratuit »), par Pour qui (« 1-2 logements ») et dans le titre de la page Tarifs anglaise. Il est absent des cartes de prix, de la FAQ et des CGU. L'ancienne page d'aide montrait une offre limitée à 5 logements, 2 membres et 2 services, avec 30 jours d'essai. À vérifier dans ton compte.

### Plans vus dans l'app

La page Abonnement présente Basic, Premium et Pro. Au rôle Manager, elle marque « Basic » comme plan actuel ; avec le compte admin, c'est « Pro », pour 8 logements sur 8 (voir I29).

| Fonction | Basic | Premium | Pro |
| --- | --- | --- | --- |
| Prix HT | Gratuit | 5,99 € par logement et par mois | 14,99 € par logement et par mois |
| Logements, équipes, services | 2 de chaque | Illimités | Illimités |
| Rôles, app mobile, notifications push, incidents, support en ligne, PriceLabs | Oui | Oui | Oui |
| Stock, pré-check-in (formulaire et photos d'identité), avis clients, modèles de messages | Non | Oui | Oui |
| Synchronisation ICS ou API Beds24 | Non | Oui | Oui |
| Facturation par logement, exports LMNP | Non | Oui | Oui |
| Assistance au paramétrage, support dédié 24 h (WhatsApp ou Meet) | Non | Oui | Oui |
| Auto-actions, messagerie IA | Non | Non | Oui |
| Channel Manager en temps réel (Airbnb, Booking.com, Abritel…) et calendrier global | Non | Non | Oui |
| Gouvernance propriétaire (mode transparence) | Non | Non | Oui |
| Booking Engine | Non | Non | Inclus |
| LuckyCover | Non | Non | À partir de 65 €/an |
| Lucky Clean | Non | + 97 €/mois | + 97 €/mois |
| Facturation électronique | Bientôt | Bientôt | Bientôt |

Pour le paiement annuel, la page promet « jusqu'à 10 % » d'économie et son aide « 2 mois gratuits (\~16 %) » : 59,99 € par an et par logement en Premium, 149 € en Pro. Le site annonce −20 % ou deux mois offerts (voir I04 et I39). L'aide chiffre aussi l'abonnement PriceLabs à environ 19,99 USD par mois et par logement.

### Options payantes

| Option | Prix annoncé sur le site | Prix vu dans l'app | Source |
| --- | --- | --- | --- |
| Lucky Clean (ménage par WhatsApp) | Sur devis | 47 €/mois, 1er mois offert (page Lucky Clean) ; 97 €/mois (page Abonnement) | Tarifs ; app |
| WhatsApp Voyageurs | Non cité | 5 € HT/mois par numéro | App |
| Lucky Cover (assurance) | Non précisé | 65, 89 ou 109 €/an TTC selon le pack, plus la marge de la conciergerie | Tarifs, Fonctionnalités ; app |
| Analyse de la concurrence (Market Intelligence dans l'app) | Environ 5 € par logement et par mois | Performance : 5 € par annonce et par mois ; Insights : 15 €/mois | Tarifs ; app |
| Facturation électronique | Incluse en Premium et Pro | 27 € de frais unique ; « Bientôt » sur la page Abonnement | Accueil, Fonctionnalités ; app |
| PriceLabs | Partenaire | Connexion gratuite, abonnement PriceLabs à part | Fonctionnalités ; app |
| Rendez-vous de configuration avec un expert | Payant, prix non précisé | Non vu | Tarifs |
| Onboarding personnalisé | 47 €, non remboursable | Non vu | FAQ, CGU |
| Site de réservation (Booking In Shine) | Communiqué en démo | Booking Engine inclus dans le Pro | FAQ ; app |
| Serrures (Nuki, Master Lock) | Add-on, prix non précisé | Pas de prix GuestLucky affiché ; Igloohome facture 2 USD par serrure et par mois ; Master Lock absent | Fonctionnalités ; app |

## Intégrations annoncées ou observées

Le site revendique « plus de 30 outils en natif » ; l'app en montre une vingtaine, dont Beds24, le prestataire du Channel Manager que le site ne nommait pas.

| Intégration | Type | Fonction | Condition | Statut |
| --- | --- | --- | --- | --- |
| Airbnb, Booking.com, Abritel, Vrbo, Expedia | Canaux de réservation | Réservations, prix, calendriers, messages | Pro (Channel Manager) ; iCal en Premium | Observé : 7 couleurs de canal dans le calendrier, avec Direct et Manuel |
| Beds24 | Prestataire du Channel Manager | Synchronisation « API Beds24 » ; champs Beds24 dans la fiche annonce (Property ID, Room ID, Daily Price Rule, PETFEE, RESORTFEE, MANAGEMENTFEE) ; les règles de prix sont publiées vers Beds24, d'après le nom technique de la case « Publier sur les OTA » | Premium et Pro | Observé (page Abonnement, fiche annonce, règles de prix) |
| Smoobu | Channel Manager tiers | Synchronisation par clé API Smoobu | Au choix, par annonce | Observé |
| iCal / ICS | Calendriers | Import et export, lien iCal Abritel | Premium | Observé ; les séjours arrivent sans prix |
| Booking In Shine | Site de réservation directe | Réservations directes synchronisées | Pro ou add-on selon la page | Contradictoire : l'app parle d'un « moteur de réservation GuestLucky » |
| Stripe | Paiement | Cautions (colonne « Compte Stripe »), demande de caution, prélèvements SEPA, abonnement, encaissement du Booking Engine (un seul compte ou celui de chaque propriétaire) | Clés Stripe à renseigner | Observé |
| PriceLabs | Revenue management | Prix dynamiques ; connexion par l'e-mail du compte PriceLabs, clé API facultative (données de quartier, 1 $ par logement et par mois), journal des échanges | Connexion gratuite, abonnement PriceLabs à part | Observé (compte admin) : activé ; l'annonce connectée affiche une erreur de création côté PriceLabs |
| Igloohome | Serrure connectée | Client ID et Client Secret | 2 USD par serrure et par mois chez Igloohome | Observé |
| Nuki | Serrure connectée | Connexion Nuki Web ; clavier Nuki nécessaire pour les codes | — | Observé |
| TTLock | Serrure connectée | E-mail et mot de passe du compte TTLock | — | Observé |
| Master Lock | Serrure connectée | — | Add-on selon le site | Absent de l'app : à vérifier |
| WhatsApp | Messagerie | WhatsApp Voyageurs (ton numéro relié par QR code) ; Lucky Clean pour le ménage | Options payantes | Observé, non activé |
| OpenAI, Google Gemini | IA générative | Réponses aux voyageurs avec ta propre clé ; Copilot sur Gemini, avec la clé de GuestLucky ou la tienne | Clé API | Observé ; absents de la politique de confidentialité (I12) |
| Claude, ChatGPT | Assistants IA externes | Consulter et agir dans le compte par le serveur MCP de GuestLucky | Clé ou connexion OAuth | Observé |
| Catapush | Notifications | Alertes sur téléphone par l'app Catapush Messenger ; alternative : notifications web par appareil (OneSignal, d'après le nom du réglage) | Identifiant Catapush dans le profil | Observé |
| Webhook HTTP | Automatisation | Action d'auto-action vers un outil externe | Pro | Observé |
| Gmail, Google Agenda, Make | E-mail, calendrier, automatisation | Non décrite (logos seulement) | Non précisée | À vérifier : rien vu dans l'app |
| QuickBooks, Sage, Cegid, Pennylane | Comptabilité | Exports | Premium | À vérifier : seul un export Excel a été vu |
| Plateforme agréée de facturation électronique (Chorus Pro selon le site) | Facturation électronique | Réception puis émission des factures au format légal | 27 € de frais unique (app) | Contradictoire (I36) |
| LuckyCover | Assurance | Casse, ménage imprévu, perte de revenus, nuisibles | Pro | Contradictoire : via Meetch (site) ; Seyna, Phenomen et Bluemore (app) |
| Market Intelligence | Données de marché | Estimations, concurrence, saisonnalité ; « plus de 20 millions d'annonces », source non nommée | 15 €/mois ou 5 € par annonce et par mois | Observé |
| Google, Apple | Authentification | Inscription et connexion | Tous | Observé |
| Case « Je ne suis pas un robot » | Anti-robot | Protection de la connexion | Tous | Observé ; outil probable reCAPTCHA (déduit) |
| PlanetHoster | Hébergement | Hébergement, sauvegardes | — | Documenté |
| Google Tag Manager | Mesure d'audience du site | — | — | Observé |
| Ausha, YouTube, Vimeo | Médias | Podcast et vidéos du site ; vidéos du livret d'accueil | — | Observé |
| Skool | Communauté | Entraide, replays | — | Observé |
| ChannelSync | Connexion Booking.com | Connecteur à choisir dans l'extranet Booking.com après une demande dans GuestLucky ; activé sous 24 à 48 h | Pro | Observé (compte admin) ; lien avec Beds24 à confirmer |
| Zoho | Comptabilité | Client Zoho créé depuis la fiche propriétaire ; compte relié par Client ID, Client Secret et Organization ID | Non précisée | Observé (compte admin), non relié |
| Iopole | Annuaire de la facturation électronique | Recherche d'une entreprise par SIREN ou par nom, pour vérifier son inscription et son adresse électronique | — | Observé (compte admin) |
| Géorisques | Données publiques | Rapport « État des risques » par logement | — | Observé (compte admin), jamais généré |

## Automatisations et notifications annoncées

GuestLucky décrit une vingtaine de déclencheurs automatiques, surtout autour du séjour du voyageur. Dans l'app, ces envois passent par les auto-actions, que tu règles toi-même ; ton compte en a 5 actives (détail dans « Dashboard : modules en détail »).

| Moment ou événement | Action | Canal | Destinataire | Source |
| --- | --- | --- | --- | --- |
| Réservation confirmée | Lien de pré-check-in | E-mail | Voyageur | Aide |
| J-7 avant l'arrivée | Message de bienvenue et lien du livret | Messagerie | Voyageur | Blog Tranquille |
| J-1, ou 2 h avant selon Fonctionnalités | Code Wi-Fi, code d'accès ou de serrure, consignes d'arrivée | Messagerie | Voyageur | Blog Tranquille, Fonctionnalités |
| Jour d'arrivée, 8 h | Rappel du ménage s'il n'est pas fait | WhatsApp | Équipe | Blog Tranquille |
| Arrivée confirmée | Message « Tout va bien ? » | Messagerie | Voyageur | Blog Tranquille |
| J+2 du séjour | Point à mi-séjour, recommandation locale | Messagerie | Voyageur | Blog Tranquille |
| J-1 avant le départ | Rappel des consignes de départ | Messagerie | Voyageur | Blog Tranquille |
| Départ + 2 h, ou départ confirmé | Création et envoi de la mission de ménage | WhatsApp | Prestataire | Blog Tranquille, FAQ |
| J+1 après le départ | Demande d'avis | Plateforme | Voyageur | Blog Tranquille, Fonctionnalités |
| J+3 après le départ | Remerciement si avis 4-5, alerte si avis 1-3 | Messagerie ; notification | Voyageur ; gestionnaire | Blog Tranquille |
| Chaque mois | Rapport de synthèse et facture | Non précisé | Propriétaire | Blog Tranquille |
| Paiement en attente | Relance de paiement | Non précisé | Voyageur | Fonctionnalités |
| Mot-clé sensible détecté | Envoi bloqué, alerte, résumé, réponse proposée | Push, WhatsApp, e-mail | Gestionnaire | Blog IA |
| Seuil de stock franchi | Alerte et commande | Non précisé | Gestionnaire | Fonctionnalités |
| Mission trop longue | Alerte et report | Non précisé | Gestionnaire | Fonctionnalités |
| Mission validée | Paiement du prestataire déclenché | Stripe | Prestataire | Fonctionnalités |
| Nouvelle mission publiée | Notification | App GuestLucky Team | Prestataire | Fiches des stores |
| Propriétaire créé | E-mail d'accès, en option | E-mail | Propriétaire | Aide |
| Modification des CGV | Préavis de 30 jours | E-mail | Client | CGU |
| Mode Tranquille actif | Seules les alertes critiques remontent | Non précisé | Gestionnaire | Blog Tranquille |

Réglages observés : « Réglage de notifications » propose 9 événements sur 4 canaux (e-mail, Catapush, notifications web, application). Dans ton compte, seules tes 5 auto-actions existent : les autres envois du tableau (point à mi-séjour, relance de paiement…) seraient à créer. Le Mode Tranquille n'a pas été trouvé.

## Rôles identifiés

Cinq rôles apparaissent dans les sources publiques. Dans l'app, les listes de l'équipe montrent 4 rôles cumulables : Manager, Menage, Technicien, Proprietaire. Le compte admin ouvre la page « Comptes » : les droits d'un membre se règlent par rôle, par annonce et par magasin, avec la visibilité du calendrier et celle des coordonnées du voyageur ; aucune matrice de droits plus fine n'a été vue. Le titulaire du compte porte le rôle « Client ».

| Rôle | Ce qui est annoncé | Accès | Sources |
| --- | --- | --- | --- |
| Gestionnaire (titulaire du compte) | Tout le tableau de bord, l'abonnement et les réglages | Application web | Toutes |
| Membre d'équipe (ménage, maintenance, conciergerie) | Permissions fixées par le gestionnaire ; missions choisies ou attribuées ; photos, incidents, factures | App GuestLucky Team, app web installée (PWA), WhatsApp ; « sans se connecter à l'app principale » | Aide, FAQ, Fonctionnalités |
| Propriétaire (mandant) | Réservations, revenus, relevés, factures | Interface propriétaire, invitation par e-mail | Aide, Fonctionnalités, Pour qui |
| Gestionnaire délégué | Gère des biens confiés par un investisseur | Non précisé | Pour qui |
| Voyageur | Livret, pré-check-in, paiement de la caution et des services, messagerie | Liens envoyés, plateformes, WhatsApp | Aide, Fonctionnalités |

L'onboarding payant parle de comptes « ménage, conciergerie, propriétaires » créés « avec les bons droits ». Le premier compte exploré porte le rôle « Manager » : 4 pages lui sont refusées (Relevé Airbnb, Comptes, création d'annonce, création de service), sans explication à l'écran. Le compte admin les ouvre toutes ; il peut aussi « se connecter » à la place d'un propriétaire ou d'un membre, ce qui n'a pas été fait.

## Incohérences et points d'attention

60 incohérences relevées : 28 entre les pages publiques (I01 à I28), dont 10 sur le prix, le contrat ou le contenu des plans, et 32 dans l'app (I29 à I60). Neuf d'entre elles (I29 à I34, I41 à I43) viennent en tout ou partie du rôle Manager : le compte admin voit juste, sauf pour l'IA (I32) et le pricing dynamique (I42). Les plus lourdes pour toi : l'IA qui ne répond plus (I32), la caution demandée sans montant (I52), le taux de commission réglé à 3 endroits (I51) et le prix incertain du Booking Engine (I54).

| # | Sujet | Ce que disent les sources | Pourquoi c'est important |
| --- | --- | --- | --- |
| I01 | Plan gratuit | « Inclus dès le Gratuit » (Accueil, Fonctionnalités), « Plan Gratuit 1-2 logements » (Pour qui), « Free » (titre Tarifs EN) ; mais seulement des plans payants (Tarifs FR, FAQ, CGU) | On ne sait pas ce qu'un nouveau client obtient sans payer |
| I02 | Remboursement | « Testé 30 jours, remboursé à 100 % » (Tarifs EN) ; « aucun remboursement » (CGU, art. 7) | Promesse commerciale contraire au contrat |
| I03 | Prix du Pro | 14,99 € HT (site) ; 14,90 € HT (CGU, art. 4) | Écart de prix contractuel |
| I04 | Remise annuelle | « −20 % » (CGU, FAQ) ; « jusqu'à 2 mois offerts » (Tarifs) ; « 149 €/an » pour le Pro (FAQ), soit environ −17 % | Trois calculs différents |
| I05 | Fonctionnement du Channel Manager | « Pas d'API tierce, c'est nous qui parlons aux canaux » (Fonctionnalités, FAQ) ; « notre prestataire d'infrastructure Channel Manager » (Confidentialité, art. 5 et 10) | Décisif pour F&T : la brique repose sur un tiers |
| I06 | Plan du Channel Manager | « Inclus dès le Gratuit » (Accueil, Fonctionnalités) ; Pro uniquement (Tarifs, FAQ) | Change le coût réel d'un parc connecté |
| I07 | Ménage WhatsApp | Inclus dans le Pro (Accueil, Fonctionnalités, FAQ) ; option sur devis (Tarifs) | Coût caché possible |
| I08 | Réservation directe | Incluse dans le Pro (Tarifs) ; add-on payant (Fonctionnalités, FAQ) | Coût caché possible |
| I09 | Serrures connectées | Igloohome inclus dans le Pro (Tarifs) ; add-on (Fonctionnalités) | Coût caché possible |
| I10 | Règle Premium / Pro | « Premium = tout sauf le Channel Manager et les IA » (FAQ Tarifs) ; pourtant interface propriétaire, loi Hoguet, journal d'audit, app PWA et géolocalisation sont marqués « Plan Pro » | Contenu réel du Premium incertain |
| I11 | Données après départ | Effacées sous 30 jours (FAQ) ; archivées 5 ans, factures 10 ans (Confidentialité) | Durée de conservation des données de tes voyageurs |
| I12 | Sous-traitant IA | L'IA lit les messages des voyageurs ; la politique de confidentialité ne cite aucun fournisseur d'IA | Point RGPD à clarifier, à ne pas reproduire dans F&T |
| I13 | Éditeur et hébergement | « Outil français », « hébergé en France » ; éditeur immatriculé à Hong Kong, hébergeur PlanetHoster (siège au Canada, datacenter de Roubaix selon la FAQ), transferts hors UE possibles | Juridiction du contrat et localisation des données |
| I14 | Copilot sur WhatsApp | Disponible (Fonctionnalités, FAQ) ; « dans l'app » (Tarifs) ; « WhatsApp Conciergerie en cours de développement » (Blog) | Fonction peut-être pas encore livrée |
| I15 | App Android | « En cours de déploiement courant 2026 » (FAQ) ; une fiche Google Play et des fichiers APK existent depuis fin 2024 ; la fiche Google Play et le lien iOS du site renvoyaient une erreur 404 lors de la vérification | Disponibilité réelle de l'app équipe |
| I16 | Horaires du support | « 24h/24, 7j/7, réponse sous 24 h » (Accueil, Tarifs, FAQ) ; « lun-ven 9h-19h » (Contact) ; délais annoncés de 2 min à 24 h | Niveau de service réel inconnu |
| I17 | Chiffres clés | « +10 000 logements » (Accueil, À propos) ; « 2 800 logements, 312 clients » (Pour qui) ; note 4,8/5 sur 42 avis (Accueil) ou 4,9/5 (Pour qui) | Taille réelle du service inconnue |
| I18 | Témoignages | Mêmes prénoms, chiffres différents : Julien M. (12 logements ou 14 mandants), Thomas R. (8 ou 9 biens), Claire L. (5 ou 7 logements) ; photos de l'accueil servies par randomuser.me, un générateur de portraits | Preuves sociales à prendre avec prudence |
| I19 | Date du live | Pop-up et Événements : 15 octobre 2026 ; page d'inscription et pop-up du blog : 16 juillet 2026, date passée | Les inscrits voient une date dépassée |
| I20 | Anciennes pages en ligne | L'ancienne aide montre une grille avec essai de 30 jours et limites, un ancien numéro WhatsApp, une app mobile « en développement » et des restes d'éditeur (« Edit Template ») | Informations périmées trouvables par les moteurs de recherche |
| I21 | Langues | Livret en 3 langues (Accueil) ou 6 (Tarifs) ; liste avec le néerlandais (Fonctionnalités) ou le portugais (Blog IA) | Pages non synchronisées |
| I22 | Envoi du code Wi-Fi | 2 h avant l'arrivée (Fonctionnalités) ; J-1 (Blog, FAQ) | Réglage par défaut inconnu |
| I23 | Exemples pour l'IA | 5 exemples (FAQ) ; 2 à 3 (Blog IA) | Détail |
| I24 | Durée de la démo | 30 min (Accueil, Tarifs, Contact) ; « environ 1 h » (Démo) | Détail |
| I25 | Nombre de modules | « 7 super-pouvoirs + 22 modules » ; « 30+ modules » ; « 3 choses que personne ne fait », mais 2 présentées | Détail |
| I26 | FAQ | « 23 réponses » annoncées, 27 questions affichées | Détail |
| I27 | Dirigeant | « Martin (CEO) » (Contact, rubrique presse) ; « Sébastien More, fondateur et CEO » (Mentions légales) | Détail éditorial |
| I28 | Cookies | La politique annonce « accepter, refuser ou paramétrer » ; la bannière n'offre que « Refuser » et « Accepter » | Détail de conformité |

### Relevées dans l'app (étape 2)

| # | Sujet | Ce qu'on voit | Pourquoi c'est important |
| --- | --- | --- | --- |
| I29 | Plan affiché | Au rôle Manager, la page Abonnement indique « Votre plan actuel » : Basic (2 logements inclus), alors que le compte a 8 annonces, 5 auto-actions et le calendrier Channel Manager, réservés au Pro. Le compte admin affiche bien « Pro », pour 8 logements sur 8. | Un Manager lit un plan faux ; pour toi, le plan est clair |
| I30 | Nombre de logements | Au rôle Manager : 8 annonces (liste, calendrier) mais 0 logement (Paramétrage facturation, performance par logement dans Analyses) et « Ajoutez une annonce d'abord » (Market Intelligence). Le compte admin voit bien 8 logements partout. | Un Manager travaille sur des chiffres faux sans le savoir |
| I31 | Propriétaires | Au rôle Manager : « Aucun propriétaire enregistré » (Controle & saisie) et « Aucun propriétaire trouvé » (Facturation auto). Le compte admin voit les 2 propriétaires. | Un Manager ne peut pas préparer la facturation des propriétaires |
| I32 | IA voyageurs | Au rôle Manager, Paramètres IA est vide (clé « À FAIRE », 0 réponse). Le compte admin montre l'IA active sur Gemini pour 8 annonces et 32 réponses envoyées, mais « 0 messages traités » ; sa configuration globale affiche « ne répond plus » depuis une erreur Gemini (code 503) du 22/09/2026, alors que la liste indique « Actif ». | Tes voyageurs peuvent rester sans réponse alors que l'IA paraît active |
| I33 | Pages refusées | Au rôle Manager, un menu ou un bouton mène à « Accès non autorisé » (GL-403) : Relevé Airbnb, Comptes, « Nouvelle annonce », création de service. Le compte admin les ouvre. | Un Manager voit des fonctions inutilisables, sans explication |
| I34 | Page en erreur | Au rôle Manager, « Facturation » (les abonnements) renvoie « Erreur serveur » (GL-500) au lieu d'un refus ; le compte admin l'ouvre (cartes, transactions). | Une erreur technique au lieu d'un message clair |
| I35 | Prix de Lucky Clean | 47 €/mois, 1er mois offert (page Lucky Clean) ; 97 €/mois (page Abonnement) ; « sur devis » (site) | Trois prix pour la même option |
| I36 | Facturation électronique | Inscription à 27 € (page Facturation électronique) ; « Bientôt », « Disponible Q3 2026 », « Tarif à venir » (page Abonnement) ; incluse en Premium et Pro via Chorus Pro (site) | Obligation légale dès septembre 2026 : l'offre réelle doit être claire |
| I37 | Assureur LuckyCover | Via Meetch (site) ; Seyna, Phenomen, revendu par Bluemore (app) ; « jusqu'à 1M€ » (page Abonnement), sans plafond précisé dans les 3 packs | Tu engages ta responsabilité d'intermédiaire auprès de tes propriétaires |
| I38 | Plan des auto-actions et des modèles | Auto-actions en Premium (site), en Pro (app) ; modèles de messages « dès le Gratuit » (site), en Premium (app) | Coût réel des automatisations incertain |
| I39 | Remise annuelle | « Jusqu'à 10 % » (page Abonnement) ; « 2 mois gratuits (\~16 %) » (aide de la même page) ; −20 %, 2 mois offerts ou 149 €/an (site) | Quatrième calcul différent |
| I40 | Langues | 5 langues pour l'annonce (FR, EN, ES, PT, DE) ; 7 dans l'espace voyageur (avec l'arabe et le chinois, sans l'italien) ; 4 pour l'interface ; 6 sur le site, avec l'italien et le néerlandais ou le portugais | Livret et messages peut-être pas dans la langue promise |
| I41 | Clés Stripe | Prélèvements SEPA : « Clés Stripe manquantes : renseignez-les dans Mon profil ». Le profil du Manager n'a aucun champ Stripe ; celui de l'admin en a deux (clé publique, clé secrète), encore vides. | Seul l'admin peut activer les prélèvements SEPA |
| I42 | Accès selon le plan | Réservations directes, calendrier Channel Manager et LuckyCover (Pro) s'ouvrent. Les réglages du Booking Engine renvoient vers les offres pour le Manager, pas pour l'admin. Pour tous, « Activez le pricing dynamique » mène à Market Intelligence, alors que le Revenue Management est inclus. | Règle d'accès difficile à comprendre |
| I43 | Fonctions hors menu | Au rôle Manager, Auto Actions (5 règles, 187 envois) n'est dans aucun menu : on y arrive par Templates. L'admin la trouve dans le groupe Automatisations. Idées de visite s'ouvre par la fiche annonce. | Pour un Manager, une fonction qui écrit aux voyageurs est difficile à retrouver |
| I44 | Défauts reconnus par GuestLucky | Le guide des auto-actions (19/09/2026) signale : « Réservation modifiée » ne se déclenche pas ; « Tag retiré » seulement à la main ; « Pays du voyageur » bloque l'envoi ; exclure plusieurs logements envoie partout ; « Nouvelle réservation » et « Réservation confirmée » partent ensemble | Pièges à corriger dans F&T, pas à copier |
| I45 | Mode Tranquille | Mis en avant sur l'accueil et le blog ; aucun réglage « Mode Tranquille » trouvé dans l'app | Argument de vente non vérifiable |
| I46 | Statuts selon l'aide | Missions : À faire, En cours, Terminée, Non assignée (aide) contre À faire, Disponible, En cours, Terminé, Annulé (calendrier) ; incidents : Ouvert, En cours, Résolu, Fermé (aide) contre Réglé, Non réglé (écran) | Les statuts à reprendre ne sont pas sûrs |
| I47 | Action « Envoyer un email » | « T'écrit à toi, pas au voyageur » (guide) ; « même principe, en email » qu'un message au voyageur (aide) ; aucun champ destinataire | Un e-mail censé partir au voyageur peut ne jamais lui arriver |
| I48 | Action « créer une mission » | Citée dans l'aide des auto-actions ; absente des 7 types d'action proposés | Fonction promise introuvable |
| I49 | Droits de la clé MCP | « Lecture seule » (aide) ; « consultation + actions selon votre rôle » (page) ; guides où l'assistant « agit » après confirmation | Tu ne sais pas si un assistant branché peut modifier ton compte |
| I50 | Contenu des plans selon l'aide | L'aide de la page Abonnement dit que tous les plans incluent Lucky Copilot, Lucky Clean et les Auto Actions ; la même page réserve les auto-actions au Pro et facture Lucky Clean 97 €/mois | Contradiction sur une même page |
| I51 | Taux de commission | Réglé sur la fiche propriétaire (aide Facturation auto), sur l'annonce (Paramétrage facturation, aide Revenus conciergerie) et par défaut dans Mon profil | Risque de facturer un propriétaire au mauvais taux |
| I52 | Caution sans montant | L'espace voyageur d'un séjour à venir demande la caution avec un bouton « Payer maintenant € » sans montant ; la fiche de ce logement n'a pas de montant de caution | Le voyageur ne peut pas débloquer son livret, ou paie un montant inconnu |
| I53 | Aperçu du livret | Dans l'aperçu de l'éditeur, les liens Accueil, Services et Autour de moi mènent à « Oops quelque chose s'est mal passé » | Impossible de tester le livret comme un voyageur avant de l'envoyer |
| I54 | Prix du Booking Engine | « 5 EUR / mois par annonce activée » (page Booking Engine et son aide) ; « désormais inclus dans le plan Pro » (aide de la page Abonnement) et « Inclus dès 14,99 € » (comparatif des plans) | Tu ne sais pas si la réservation directe te coûterait en plus |
| I55 | Compteur de facturation | Paramétrage facturation (compte admin) : « Sans commission : 16 » pour 8 logements | Un chiffre faux sur la page qui prépare les factures |
| I56 | Fiche propriétaire | L'aide cite civilité, IBAN et commission ; le formulaire de création n'a ni civilité, ni IBAN, ni commission (commission et clés Stripe seulement en modification, IBAN nulle part) | Pas d'IBAN dans l'outil pour reverser les loyers |
| I57 | Paiement des services | « Stripe obligatoire » (aide) ; paiement Stripe, externe ou manuel au choix (formulaire) ; l'aide vante une photo du service, sans champ pour l'ajouter | Règle de paiement des services incertaine |
| I58 | Statuts des prospects | Aide : À rappeler, En cours, Perdu, Signé ou Converti ; formulaire : Nouveau, Contacté, À rappeler, Sans suite, Converti | Suivi commercial sans règle claire |
| I59 | Ce qu'est Lucky Clean | « Application mobile dédiée » des ménages (aide des membres d'équipe) ; assistant WhatsApp payant, 47 €/mois (page Lucky Clean) ou 97 €/mois (page Abonnement) | Tu ne sais pas ce que tes prestataires utilisent ni ce que ça coûte |
| I60 | Mode de synchronisation | Profil admin, onglet Mode de gestion : « Mode ical » ; onglet Channel Manager : « Channel Manager GuestLucky », « Actif » | On ne sait pas quel mode fait foi pour tes réservations |

### Observations UX et accessibilité

- **U01** — L'inscription libre est cachée : aucun bouton « Créer un compte » ou « Essai » sur le site ; on y arrive seulement par « Se connecter » > « Créer un compte ».
- **U02** — Le zoom est bloqué sur les pages de l'application (réglage d'affichage « user-scalable=no ») : gênant pour les personnes malvoyantes sur mobile.
- **U03** — Le formulaire d'inscription n'affiche ni case CGU, ni choix de plan, ni mention d'essai ; seul le téléphone est marqué obligatoire.
- **U04** — Le site tutoie ; l'application et la page du live vouvoient.
- **U05** — Sur les pages sans version anglaise, le bouton « EN » renvoie vers l'accueil anglais et fait perdre la page en cours.
- **U06** — Trois numéros WhatsApp coexistent (logiciel, Academy, ancien support), ce qui brouille le bon canal.
- **U07** — Les pages de prise de rendez-vous n'affichent rien sans JavaScript ; le parcours est à tester dans un navigateur.
- **U08** — Le pied de page du blog n'a pas de liens légaux.
- **U09** — Le site (bleu nuit) et l'application (violet) n'ont pas la même couleur principale.

Dans l'app (étape 2) :

- **U10** — Tutoiement et vouvoiement mélangés : le tableau de bord vouvoie ; Paramètres IA, LuckyCover et le guide des auto-actions tutoient.
- **U11** — Finitions : « Dolar ($) », « Enregister », « Addresse », « Réservation concerné », « Réclamation reglé » ; textes sans accents (« Serrures connectees », « Idees de visite », « Cle MCP ») ; titres d'onglet vides ou mal encodés (« Accès non autorisé ») ; libellé technique « Prix total formaté » ; champ « Type a message » en anglais.
- **U12** — Les notifications sur téléphone passent par une app tierce à installer (Catapush Messenger) ; les notifications web sont l'alternative.
- **U13** — TTLock demande l'e-mail et le mot de passe du compte TTLock, que GuestLucky doit donc conserver (déduit) ; Igloohome et Nuki passent par une clé ou une autorisation.
- **U14** — Bonnes idées à reprendre : la marge réelle du ménage entre un départ et une arrivée, l'explication des chiffres incomplets (séjours iCal sans prix), l'aperçu « X de tes 30 dernières réservations correspondent » avant d'activer une auto-action, le bouton « Aide » sur chaque page, le livret verrouillé jusqu'au paiement de la caution, le compte à rebours avant l'ouverture et la fermeture des informations pratiques après le départ.
- **U15** — Espace voyageur : « Instructions de Checking », « Checking diifcile », une clé de traduction affichée telle quelle (« traveler.Machine à café… »), boutons « Yes » et « No » en anglais sur une page en français.
- **U16** — Aides pas à jour : l'aide des serrures ne cite qu'Igloohome alors que Nuki et TTLock sont proposés ; l'aide de la fiche annonce parle de 6 onglets pour 9 ; « Voir toutes les notifications » ramène au tableau de bord.
- **U17** — Analytics calcule l'occupation sur toute l'année, mois vides compris : 7,7 % pour des logements actifs depuis août ou septembre ; les évolutions affichent « +100 % » faute d'année de comparaison.
- **U18** — Messages peu clairs : « Aucun channel » s'affiche à côté de « Booking actif » sur chaque logement ; l'erreur PriceLabs s'affiche en anglais brut ; l'alerte « ne répond plus » de l'IA n'apparaît que dans sa configuration globale.

## Lecture F&T (recommandations, pas des observations)

Pour F&T, la bonne question n'est pas « comment tout copier » mais « quoi construire, quoi brancher, quoi laisser à GuestLucky ».

1. **Ne pas reconstruire le Channel Manager.** Airbnb n'accepte plus de nouvelles demandes d'accès à son API et choisit lui-même ses partenaires ([Hospitable](https://hospitable.com/airbnb-partnerships), [Elfsight](https://elfsight.com/blog/how-to-get-and-use-airbnb-api-partnership-and-integration/)). GuestLucky raconte que sa première version est morte pour cette raison en 2018 ([À propos](https://www.guestlucky.com/a-propos.html)) et déclare aujourd'hui un « prestataire d'infrastructure Channel Manager » ([Confidentialité](https://www.guestlucky.com/politique-confidentialite.html)). Si GuestLucky, dont c'est le métier, passe par un tiers, un outil construit seul ne fera pas mieux. L'app le confirme : ce tiers est Beds24 (page Abonnement : « Synchronisation ICS / API Beds24 » ; onglet Channel Manager aux champs Beds24).
2. **La messagerie avec les voyageurs Airbnb et Booking passe par la même porte** (déduit). Sans accès à l'API, l'IA de F&T ne pourra pas répondre sur ces plateformes ; elle ne parlera aux voyageurs que par WhatsApp, e-mail ou ton propre site.
3. **Trois options réalistes pour la synchronisation :**
   - garder GuestLucky pour synchroniser et construire F&T autour : environ 48 € HT par mois pour tes 8 logements en Premium (iCal), environ 120 € HT en Pro ;
   - se limiter à l'iCal : gratuit, mais seulement les dates bloquées, sans prix ni messages, avec un délai de mise à jour ;
   - passer par un Channel Manager qui ouvre une API, comme GuestLucky le fait avec Beds24 (ou Smoobu, aussi proposé) : payant, et demande une intégration technique. C'est l'option que tu as retenue.
4. **Trier les 59 fonctionnalités en trois paniers** grâce à la colonne « Dépendance externe » (proposition à valider ensemble) :
   - *Logiciel pur, faisable avec Claude Code* : annonces, équipe, missions, incidents, stock, livret d'accueil, modèles de messages, statistiques, espace propriétaire, relevés, journal d'audit.
   - *Service tiers, avec un compte à ouvrir* : paiements et caution (Stripe), WhatsApp (compte WhatsApp Business), IA (fournisseur d'IA), serrures (API du fabricant), envoi d'e-mails.
   - *Porte fermée ou cadre réglementé* : Channel Manager et messagerie des plateformes, facturation électronique, registre loi Hoguet si tu détiens une carte G ; à ne pas développer sans avis spécialisé.
5. **Ne pas reproduire les angles morts relevés** : citer tous ses sous-traitants (IA comprise) dans la politique de confidentialité, garder une seule source pour les prix, aligner les promesses commerciales et les CGU.

L'étape 2 a rapporté les champs, statuts, réglages et rôles attendus (sections Dashboard). Elle ajoute deux pistes : reprendre les bonnes idées vues dans l'app (livret déverrouillé par la caution, aperçu d'une auto-action sur tes 30 dernières réservations, marge réelle du ménage, serveur MCP pour piloter le compte depuis Claude) et corriger ses défauts (I29 à I45). La structure retenue est dans la [Structure F&T — cahier des charges](cahier-des-charges-gestion.md) : mêmes fonctions que GuestLucky, menu réorganisé (option B, choisie le 26/09/2026).

## Limites et sources

L'étape 1 a été réalisée le 26/09/2026 par lecture des pages publiques, sans rien soumettre ni se connecter.

- Étape 1 : aucun écran interne de l'application n'a été vu ; l'étape 2 l'a fait.
- Les widgets de prise de rendez-vous, chargés en JavaScript, n'ont pas été rendus.
- Les pages anglaises n'ont été comparées au français que pour les tarifs.
- 9 articles de blog sur 11 n'ont pas été lus en détail.
- La fiche App Store liée par le site et la fiche Google Play renvoyaient une erreur 404 ; l'ancienne page Propriétaires a refusé notre robot et n'est connue que par un extrait de recherche.

L'étape 2 a été réalisée le 26/09/2026, depuis ton Chrome et en lecture seule, avec ton compte Manager puis avec ton compte admin.

- Rien n'a été créé, modifié, envoyé ni activé ; une conversation voyageur a été ouverte, ce qui a pu la marquer comme lue, et trois espaces voyageurs ont été consultés, sans rien y envoyer. Avec le compte admin, pages et formulaires ont seulement été lus.
- Au rôle Manager, 5 pages n'ont pas pu être lues : Relevé Airbnb, Comptes, création d'annonce, création de service (erreur 403) et Facturation des abonnements (erreur 500). Le compte admin les a toutes ouvertes.
- Les vues équipe et propriétaire n'ont pas été ouvertes : l'admin peut « se connecter » à leur place, ce qui n'a pas été fait. Côté voyageur, l'espace a été vu pour trois séjours ; la page de paiement de la caution n'a pas été ouverte, pour ne créer aucune tentative de paiement, et aucun formulaire de pré-check-in n'est apparu. Les textes d'aide de 55 pages ont été lus ; les tutoriels vidéo n'ont pas été visionnés.
- L'app mobile GuestLucky Team n'a pas été testée.
- Les formulaires ont été lus, pas soumis : leurs contrôles et messages d'erreur restent à tester (étape 3, optionnelle).

### Sources (libellés utilisés dans les tableaux)

- [Accueil](https://www.guestlucky.com/)
- [Pour qui](https://www.guestlucky.com/pour-qui.html)
- [Fonctionnalités](https://www.guestlucky.com/fonctionnalites.html)
- [Tarifs](https://www.guestlucky.com/tarifs.html) et [Tarifs EN](https://www.guestlucky.com/tarifs-en.html)
- [FAQ](https://www.guestlucky.com/faq.html)
- [Contact](https://www.guestlucky.com/contact.html)
- [À propos](https://www.guestlucky.com/a-propos.html)
- [CGU](https://www.guestlucky.com/conditions-generales.html)
- [Confidentialité](https://www.guestlucky.com/politique-confidentialite.html)
- [Mentions légales](https://www.guestlucky.com/mentions-legales.html)
- [Démo](https://www.guestlucky.com/demo.html), [Réservation de démo](https://www.guestlucky.com/rdv/site), [Prendre rendez-vous](https://www.guestlucky.com/rendez-vous.html), [Rendez-vous accompagnement](https://www.guestlucky.com/rendez-vous-accompagnement.html)
- [Live découverte](https://www.guestlucky.com/webinaire.html), [Bootcamp](https://www.guestlucky.com/atelier-conciergerie-et-sous-location.html), [Événements](https://www.guestlucky.com/evenements.html)
- [Ressources offertes](https://www.guestlucky.com/formations.html), [Academy](https://www.guestlucky.com/formation-conciergerie-airbnb.html), [Podcast](https://www.guestlucky.com/podcast.html)
- [Blog](https://www.guestlucky.com/blog/), [Blog IA](https://www.guestlucky.com/blog/ia-voyageurs-airbnb-guide-complet-2026.html), [Blog Tranquille](https://www.guestlucky.com/blog/mode-tranquille-automatiser-conciergerie-airbnb-2026.html)
- [Aide (ancienne page)](https://www.guestlucky.com/aide-guestlucky/)
- Pages de connexion : [connexion](https://app.guestlucky.io/login), [création de compte](https://app.guestlucky.io/register), [mot de passe oublié](https://app.guestlucky.io/forgot-password)
- Fiches des stores : [App Store (US)](https://apps.apple.com/us/app/guestlucky-team/id6723890826), [App Store (NL)](https://apps.apple.com/nl/app/guestlucky-team/id6755963048), [Google Play](https://play.google.com/store/apps/details?id=com.guestlucky.guestluckyteam), [APKPure](https://apkpure.net/guestlucky-team/com.guestlucky.guestlucky_team)
- [Communauté Skool](https://www.skool.com/guestlucky-2323)
- Accès à l'API Airbnb : [Hospitable](https://hospitable.com/airbnb-partnerships), [Elfsight](https://elfsight.com/blog/how-to-get-and-use-airbnb-api-partnership-and-integration/)

Sources de l'étape 2 :

- Application GuestLucky, lue depuis ton compte Manager puis ton compte admin : pages listées dans « Dashboard : carte des écrans » et « Menu du compte admin »
- [Guide des auto-actions](https://app.guestlucky.io/docs/guide-auto-actions.html), mis à jour le 19/09/2026
