# Règles du chantier « gestion locative F&T »

À lire avant toute tâche de ce chantier. Ces règles complètent `CLAUDE.md` sans le remplacer.

> **Mise à jour du 2026-09-27 : F&T est séparé de Premium.** Premium reste en ligne sur `master` ;
> F&T se construit seul sur la branche `gestion-locative`, avec sa propre base (Premium retiré du
> code et de la base de travail). Les décisions de départ du lot G1 sont prises et notées dans
> `DECISIONS.md`. Les passages de ce fichier qui supposaient un site commun ont été adaptés.

**Ordre de priorité en cas de conflit :**

1. Les « Règles de sécurité non négociables » de `CLAUDE.md`. Le Gérant peut en changer une, mais seulement par une décision explicite, prise après que tu lui as expliqué le risque, et notée dans `DECISIONS.md`.
2. Une décision du Gérant.
3. `CLAUDE.md`, `DECISIONS.md` et `SECURITY.md`.
4. Ces règles.
5. `cahier-des-charges-gestion.md` (ce qu'il faut construire).
6. `referentiel-guestlucky.md`.

Les cahiers des charges de l'assistant (`docs/cahier-des-charges.md` et `docs/cahier-des-charges-v2.md`) restent valables, sauf sur les points que ce chantier rouvre (section « Décisions de l'assistant que ce chantier rouvre »). Signale tout autre conflit au Gérant au lieu de le trancher seul.

## Le chantier en bref

- **But** : reprendre tout le fonctionnement de GuestLucky, le logiciel de gestion locative utilisé aujourd'hui pour les 8 logements F&T, en version améliorée, le plus vite possible. Pas de recherche de revenus à ce stade.
- **F&T seulement.** Conciergerie Premium est un autre produit (conciergerie privée par abonnement), qui reste en ligne sur la branche `master` et sa propre base. Ce chantier n'y touche jamais : aucune modification de `master` ni de la base `concierge-app-prod` sans l'accord explicite du Gérant.
- **Pour la seule conciergerie du Gérant** (feuille de route du 24/09/2026) : aucune fonction de revente du logiciel, aucune notion d'« organisation ».
- **Reporté** (prévoir la place, ne pas développer) : Airbnb et Booking par un partenaire connecté (piste : Beds24), paiements en ligne (Stripe : cautions, services, réservation directe), prélèvements SEPA, facturation électronique, WhatsApp, serrures connectées.
- **En attendant** : réservations saisies à la main ou importées par lien iCal (dates seulement) ; paiements et cautions notés à la main ; messages des plateformes testés avec de fausses conversations. GuestLucky reste l'outil du quotidien jusqu'au branchement des canaux.

## Façon de travailler

Celle de `CLAUDE.md`, appliquée aux lots G1 à G8 de `plan-gestion-locative.md`. Ces lots n'ont rien à voir avec les lots L0 à L5 et A à F de `CLAUDE.md`.

1. **Un lot à la fois.** Avant de coder, présente le plan du lot en langage simple : ce que le Gérant va obtenir, ce que tu vas faire, ce qu'il devra vérifier. Puis attends son accord.
2. **Dans un lot validé, enchaîne les tâches sans redemander**, sauf dans ces cas, où tu t'arrêtes et demandes :
   - une écriture en production ;
   - une dépendance ou un service à ajouter ;
   - une décision métier absente du cahier des charges ;
   - une suppression de données ;
   - tout geste sur `master` ou sur la base de Premium.
3. **Quand le Gérant écrit « lot suivant » ou « reprends la gestion locative »** :
   - repère le premier lot qui a encore des cases vides dans le plan ;
   - dis ce qui est fait et ce qui reste ;
   - présente la suite et attends son accord.
4. **En fin de lot** :
   - `npm test`, `npx tsc --noEmit`, `npm run lint` et `npm run build` passent ;
   - vérifie aussi en version de production (`npm run build` puis `npm start`), à cause des en-têtes de sécurité (voir « Interface ») ;
   - donne 3 à 5 vérifications à faire dans le navigateur, puis dis ce qui reste ;
   - coche les tâches validées dans le plan ;
   - note les décisions dans `DECISIONS.md` et mets à jour « Où on en est » dans `CLAUDE.md`.
5. **Branche de travail `gestion-locative`.**
   - `master` fait tourner Premium en ligne : n'y fusionne jamais la gestion locative. F&T aura son propre déploiement (`DEPLOYMENT.md`).
   - Rien n'est envoyé sur GitHub sans l'accord du Gérant (c'est lui qui pousse, bouton Run).
6. Si une information métier manque, pose la question. N'invente jamais : ni prix, ni texte légal, ni avis, ni chiffre.
7. Ne demande jamais au Gérant de coller une clé ou un mot de passe dans la conversation : dis-lui où le saisir.

## Base de travail et production

- **Ne fais jamais pointer le serveur local vers la production.**
- **Base de travail (décidée au lot G1)** : `concierge-app-dev` (`kfszucjfoccqcgmmlvnc`), réaffectée à F&T et reconstruite le 2026-09-27 à partir des migrations `0000` à `0002`. Elle se remet en pause après une semaine sans activité : il suffit alors de la relancer.
- **Pas encore de base de production F&T.** `concierge-app-prod` est la base de **Premium** : ne jamais y appliquer une migration de F&T. La base de production de F&T se décidera à la mise en service (`DEPLOYMENT.md`).
- **Migration `0027` de Premium** : appliquée en production le 2026-09-27 (décision du Gérant), contrôles rejoués. Rien d'autre à faire côté Premium.
- **Migrations de F&T.**
  - Numérotation à partir de `0003`. Pièges : `docs/exploitation-agent.md`.
  - Une migration par changement, appliquée dans l'ordre par `apply_migration` sur la base de travail, puis les audits de `test/securite/` rejoués.
  - Dès que F&T aura une base de production : additives seulement (on ajoute des tables, des colonnes facultatives ou des valeurs d'énumération ; on ne renomme ni ne supprime ce que le code en ligne utilise), et une migration part en production avant le code qui s'en sert.
- **Autres chemins vers la production.**
  - L'outil Supabase de Claude Code atteint aussi `concierge-app-prod` (Premium) : vérifie le projet avant chaque appel.
  - Aucune écriture en production (données, migration, audit) sans l'accord du Gérant.
  - N'utilise jamais `drizzle-kit push` ni `drizzle-kit migrate` : ils sautent les migrations écrites à la main (règles d'accès, déclencheurs).
  - Données fictives et comptes de test : dans un script à part, comme `seed-dev-accounts.sql`, jamais dans une migration numérotée.
  - Les prévisualisations Vercel de la branche n'ont aucune variable : ne leur donne jamais les clés de production.
- **Données fictives uniquement** dans la base de travail et dans les tests : jamais de vraies données de voyageurs, de propriétaires ou de l'équipe, jamais les vrais liens iCal des annonces.

## Décisions de l'assistant que ce chantier rouvre

Retenues au lot G1 (2026-09-27, `DECISIONS.md`) : elles découlent de la demande du Gérant de reprendre intégralement GuestLucky. S'y ajoute l'envoi de messages par le site (brouillon à valider par défaut).

- **Réservations, calendrier et prix gérés dans F&T**, avec import iCal des annonces Airbnb et Booking en attendant le partenaire canaux. Le cahier d'origine confiait tout cela à un logiciel tiers (ADR-1) et réservait l'iCal aux logements sans plateforme (ADR-3).
- **Règles de prix avec plancher et plafond** (lot G4). La « tarification dynamique » est hors périmètre dans les deux cahiers.
- **Hors périmètre de la version 2, repris ici** :
  - photos de ménage et d'incident (G5) ;
  - codes d'accès chiffrés, affichés dans l'espace voyageur (G6). Aujourd'hui, le guide et l'assistant ne lisent jamais `secret_logement` ;
  - traduction du livret (G6).
- **Liens d'accès réutilisables et révocables.** Le cahier d'origine prévoit des liens « à usage unique qui expirent ».
- **Enregistrement d'IBAN et de mandats SEPA** : voir « Données bancaires » dans « Règles techniques propres à ce dépôt ».

## Ce qui existe déjà et que tu réutilises

Lis `DATABASE.md` (§ 2 bis) et `src/server/db/schema.ts` avant de nommer une table : on complète une table existante plutôt que d'en créer une seconde pour la même chose.

| Existe | Où | Pour ce chantier |
| --- | --- | --- |
| Tables utilisées : `profiles`, `proprietaire`, `bien_prospect`, `logement`, `fiche_connaissance`, `regle`, `action`, `demande`, `message_agent`, `rendez_vous` | `schema.ts` | À compléter par de nouvelles colonnes, pas à dupliquer |
| Tables créées, vides, jamais utilisées : `reservation`, `voyageur`, `incident`, `menage`, `prestataire`, `lien_acces`, `secret_logement` | `schema.ts` | Point de départ des réservations, voyageurs, incidents, missions, équipe, accès par lien et codes d'accès |
| Cadre de l'espace du Gérant, menu, libellés en français, formulaires qui gardent la saisie | `src/components/espace/` (`navigation.ts`, `libelles.ts`), `src/hooks/envoyer-sans-vider.ts` | Les écrans de gestion s'y ajoutent |
| Tableau de bord du Gérant (« À traiter », parc) | `/admin/dashboard` | Le tableau de bord du jour s'y intègre |
| Prospects F&T, fiche d'un prospect, formulaire d'estimation, réglages d'autonomie | `/admin/ft`, `/admin/ft/[id]`, `/admin/ft/regles`, `/proprietaires`, `src/server/agent/estimation.ts` | Base des prospects et de la partie propriétaires du site |
| Logements, leurs sections (accès, équipements, règles, dépannage) et leur activation pour l'assistant | `/admin/fiches/logements/[id]`, `src/lib/agent/fiches-modele.ts` | Base de la fiche logement et du livret |
| Guide voyageur par logement | `/guide/[id]` | Base du livret (voir « Accès ») |
| Portail propriétaire | `/proprietaire/[id]` | Base de l'espace propriétaire (voir « Accès ») |
| Boîte de réception et assistant : brouillons à valider, escalades, garde-fous, journal | `/admin/boite`, `src/lib/agent/` | Base de la messagerie et de l'IA voyageurs : une seule boîte, un seul noyau |
| Dates à l'heure de Paris | `src/lib/dates.ts` | À utiliser partout |
| Tâche planifiée quotidienne | `/api/cron/relances`, `vercel.json` (8 h UTC) | Elle empêche aussi la mise en pause de la base de production : ne pas la retirer |

## Correspondance entre les 36 objets du cahier des charges et les tables

Noms en français, en `snake_case`, comme le reste de F&T. C'est une proposition, à confirmer au lot G2 après lecture de `schema.ts`.

| Objet du cahier des charges | Table | Remarque |
| --- | --- | --- |
| Utilisateur | Gérant : `profiles` (rôle `admin`). Les autres : liens personnels (`lien_acces`) | Rôles : `admin`, `en_attente` ; un rôle s'ajoute par une valeur d'énumération |
| Propriétaire | `proprietaire` (existe) | Même table pour prospects et clients ; ajouter prénoms, adresse, forfait consommables… Pour l'IBAN, voir « Données bancaires » plus bas |
| Prospect | `proprietaire` et `bien_prospect` (existent) | Les statuts de la base (`prospect`, `en_discussion`, `client`, `perdu`) sont utilisés en ligne : ne pas les renommer. Ajouter une valeur si besoin (par exemple `a_rappeler`, affichée « À rappeler ») et afficher les libellés du cahier (Nouveau, Contacté, À rappeler, Sans suite, Converti) par `libelles.ts` |
| Logement | `logement` (existe) | Aujourd'hui, `statut` actif ou inactif veut dire « activé pour l'assistant » : l'archivage est une autre notion, dans une autre colonne |
| Synchronisation | `synchronisation_logement` | Liens iCal entrants et sortants ; identifiants du partenaire canaux plus tard |
| Règle de prix | `tarif_saison`, `regle_prix`, `restriction_calendrier` | Ne pas confondre avec `regle` (autonomie de l'assistant) |
| Réservation | `reservation` (existe, vide) | Compléter : code, heures, adultes, enfants, bébés, montants détaillés, transport, remarques |
| Voyageur | `voyageur` (existe, vide) | `consentement_memoire` et `date_purge_prevue` existent déjà |
| Tag | `etiquette`, `reservation_etiquette` | |
| Caution | `caution` | États notés à la main en attendant Stripe : Demandée, Reçue, Rendue, Retenue |
| Conversation et message | `conversation` et `message_agent` (existe) | Relier à la boîte de réception (`demande`) : une seule boîte pour le Gérant |
| Modèle de message | `modele_message` | |
| Automatisation | `automatisation`, `execution_automatisation` | Voir « Automatisations et IA » |
| Réglage IA | `regle` et `fiche_connaissance` (existent), plus `reglage_ia` si besoin | L'IA voyageurs est une mission du noyau existant |
| Mission | `menage` (existe, vide) | Garder `menage` et lui ajouter un type (Ménage, Intervention, Autre) : une migration ne renomme rien |
| Mission récurrente | `mission_recurrente` | |
| Check-list | `checklist`, `element_checklist` | Ou la colonne `menage.checklist` existante : proposer |
| Incident | `incident` (existe, vide) | Réutiliser `gravite`, `prestataire_id` et `cout_estime` ; ajouter « refacturable » et les 4 statuts |
| Réclamation | `reclamation` | |
| Avis ménage | `avis_menage` | |
| Article de stock | `article_stock`, `categorie_stock`, `niveau_stock`, `mouvement_stock` | |
| Magasin | `magasin` | |
| Service et commande | `service`, `commande_service` | |
| Livret d'accueil | Sections du logement dans `fiche_connaissance`, plus `bloc_livret` pour la présentation | Une seule saisie : le livret et l'assistant lisent les mêmes informations |
| Paiement | `paiement` | Comprend la paie des prestataires |
| Facture | `facture`, `ligne_facture`, `client_facturation`, `article_facturation` | Numérotation sans trou |
| Profil légal | `profil_legal` | Une seule ligne |
| Réglage de facturation par logement | `reglage_facturation_logement` | |
| Relevé propriétaire | `releve_proprietaire` | |
| Mandat SEPA | `mandat_sepa` | Voir « Données bancaires » plus bas |
| Taxe de séjour | `taxe_sejour` | |
| Document | `document`, plus un espace de stockage privé | |
| Journal d'audit | `action` (existe) | Écriture seule, imposée par la base. Pas de second journal |
| Notification | `notification` | Voir « Notifications du Gérant » dans la section « Interface » |
| Avis client | `avis_client` | Le brouillon de réponse est une mission de l'assistant (« Suite possible » du cahier v2) |
| État des risques | `etat_risques` | |

Tables techniques probables : `membre_logement` et `membre_magasin` (ce qu'un membre de l'équipe peut voir), et `lien_acces` complété pour les liens de séjour, d'équipe et de propriétaire.

Aucune colonne pour un secret de service (clés Stripe des propriétaires, identifiants de serrures) : il viendra avec la prise concernée.

## Décisions prises au lot G1 (2026-09-27)

Détail et raisons : `DECISIONS.md`, « Décisions de départ du chantier gestion locative ». En bref : base de travail `concierge-app-dev` ; `0027` appliquée en production Premium ; liens personnels réutilisables, révocables et qui expirent pour l'équipe, les propriétaires et les voyageurs ; aucun IBAN enregistré pour l'instant (« IBAN reçu » et 4 derniers caractères) ; décisions rouvertes retenues ; écrans sous `/admin/…` ; tâches fréquentes par Supabase Cron (`pg_cron` et `pg_net`, secret dans le coffre de Supabase), mises en place au lot G4 ; vouvoiement par défaut ; toutes les tâches à « Propose ».

## Accès

Le cahier des charges prévoit des rôles cumulables : gestionnaire, équipe terrain, comptable, propriétaire, et le voyageur sans compte. `profiles.role` n'a qu'une valeur par compte (`admin`, `en_attente`).

**Décision (G1) : liens personnels** (vérifiés côté serveur, réutilisables, qui expirent et se révoquent, sans compte) :
- Le Gérant envoie le lien lui-même (SMS, WhatsApp), sans service d'e-mail.
- `lien_acces` existe, mais incomplet : jeton en clair, expiration, `used_at` pour un usage unique, rattaché à un propriétaire ou à un prestataire. Il faut ajouter un jeton haché, la révocation et le séjour.
- Réutilisable plutôt qu'à usage unique : sur iPhone, une app installée ne partage pas les cookies de Safari.

**Vrais comptes avec de nouveaux rôles** : seulement le jour où un gestionnaire ou un comptable doit travailler dans la gestion. Cela suppose un service d'e-mail : sans SMTP personnalisé, Supabase n'écrit qu'aux membres de son équipe.

**Liens existants, permanents et non révocables** :
- **`/proprietaire/[id]`** s'ouvre avec l'identifiant du propriétaire. Avant d'y montrer des montants ou des relevés, passe-le à l'accès révocable.
- **`/guide/[id]`** s'ouvre avec l'identifiant du logement, sans expiration. Chaque voyageur passé garde le lien.
  - N'y ajoute rien de plus que ce qu'il montre aujourd'hui.
  - Le livret complet ne s'affiche qu'en aperçu pour le Gérant, jusqu'au lien de séjour révocable (G6). Le sort de `/guide/[id]` se décide alors avec le Gérant.

## Règles techniques propres à ce dépôt

- **Requêtes** : client Supabase (`@supabase/ssr`), jamais le client Drizzle à l'exécution. Drizzle sert au schéma et aux migrations (`DECISIONS.md`).
- **Écrans du Gérant** : chaque action serveur commence par `assertRole("admin")` et passe par la session du Gérant, donc par la RLS.
  - Ajoute chaque nouveau fichier d'actions à la liste des modules de `src/server/agent/securite-roles.test.ts`, sinon le test ne le voit pas.
  - Range chaque action dans `ACTIONS_GERANT` ou, si elle est publique, dans `ACTIONS_PUBLIQUES` avec sa raison.
- **Pages et actions sans session** (espace voyageur, équipe ou propriétaire par lien) :
  - La clé de service n'y est permise qu'avec un contrôle applicatif écrit dans `DECISIONS.md`, comme pour les usages déjà documentés (agent, tâche planifiée, guide voyageur, portail propriétaire, chat public, formulaire d'estimation — ces deux derniers régularisés au lot G1).
  - Le jeton est vérifié côté serveur avant toute lecture, et la requête ne sélectionne que les colonnes à montrer.
  - Chaque action par lien a son test : un jeton absent, expiré ou révoqué est refusé sans lecture ni écriture.
  - Les nouvelles adresses publiques s'ajoutent à `PUBLIC_PATHS` (`src/lib/supabase/middleware.ts`).
  - Le flux iCal sortant est une adresse publique : jeton dans l'adresse, dates seulement.
  - Une action publique suit le modèle de `src/server/agent/estimation.ts` : champ piège, délai minimum, limite de débit. Cette limite est en mémoire, donc inefficace sur Vercel (`SECURITY.md` §6). Pour une action publique qui écrit en base, ajoute un plafond vérifié en base, ou signale la limite au Gérant avant la mise en ligne.
- **RLS** : chaque nouvelle table a la RLS activée et au moins une policy (admin). Ajoute-la à la liste de `test/securite/rls-audit.sql`. Une table écrite par quelqu'un d'autre que l'admin suit le modèle des verrous d'écriture (`0027`, `test/securite/droits-utilisateurs.sql`), et l'audit est adapté en conséquence.
- **Plus de colonne `activite`** depuis la séparation : le site n'a qu'une activité.
- **Journal** : chaque création, modification ou envoi sensible écrit une ligne dans `action` (`src/lib/agent/journal.ts`), avec son auteur. N'y écris que des identifiants et des faits, jamais un nom, un téléphone, un e-mail ni une adresse IP. Ainsi, la suppression RGPD d'un voyageur ne touche jamais au journal.
- **Codes d'accès** :
  - Jamais en clair dans une fiche, un livret, un modèle de message ou le journal.
  - Ils vivent dans `secret_logement`, chiffrés, avec la clé dans les variables d'environnement.
  - Ils ne partent que si la réservation est confirmée, le destinataire vérifié et la fenêtre de temps ouverte (règles non négociables de `CLAUDE.md`).
- **Données bancaires** :
  - `SECURITY.md` §3 et `ARCHITECTURE.md` posent qu'aucune donnée bancaire n'est stockée, et `/confidentialite` l'affirme.
  - Enregistrer l'IBAN d'un propriétaire ou un mandat SEPA est donc une décision du Gérant, à prendre au lot G1. Deux options : ne rien stocker (la fiche note « IBAN reçu » et les 4 derniers caractères), ou le chiffrer comme les codes d'accès.
  - Il est toujours affiché masqué, et jamais sélectionné par l'assistant, le portail ou un export (`src/lib/agent/donnees-bancaires.ts`).
  - Décision G1 : rien n'est enregistré pour l'instant. Mets à jour `/confidentialite`, `SECURITY.md` et `DECISIONS.md` avant d'enregistrer le premier IBAN.
- **Coordonnées des voyageurs** : jamais visibles des propriétaires ; pour l'équipe, selon le réglage de chaque membre.
- **Montants** : convention existante `numeric(10,2)` en euros. Tout calcul (commission, relevé, facture, prix) se fait en centimes entiers dans le code, avec des tests.
- **Dates** :
  - arrivée et départ en `date`, le jour de départ exclu comme dans l'iCal ;
  - horodatages en `timestamptz` ;
  - affichage et échéances (« J-2 à 10 h ») à l'heure de Paris, avec `src/lib/dates.ts`.
- **Envois** :
  - Sans `RESEND_API_KEY`, rien n'est simulé : l'envoi est ignoré et journalisé, comme le fait la relance quotidienne (journal « email_non_configure »). `alerterGerant` ne laisse aujourd'hui aucune trace : ne pas le prendre pour modèle.
  - Chaque envoi automatique a une clé d'unicité, pour ne jamais partir deux fois.
- **Import iCal** :
  - chaque séjour se repère à son identifiant (UID) ;
  - un séjour disparu du flux est signalé comme annulé, pas supprimé ;
  - une seule mission de ménage de départ par réservation.
- **Archiver plutôt que supprimer.** Aucune suppression de données sans confirmation du Gérant.
- **Next.js 16** : lis la documentation de `node_modules/next/dist/docs/` avant d'écrire du code (`AGENTS.md`). `params` et `searchParams` sont asynchrones, et le garde des routes est `src/proxy.ts`.
- **Nouvelle dépendance** : explique en une ligne à quoi elle sert. Préfère ce qui existe : Radix, zod, lucide, `src/components/ui/`.

## Interface

- **Un seul thème : « Nuit en forêt »** (décision du 2026-09-27), pour tout le site : pages publiques, espace du Gérant, espaces voyageur, propriétaire et équipe.
  - Les couleurs sont dans `globals.css`, pas dans les paramètres. Les couleurs du livret se choisissent parmi celles du thème, sans nouvelle police.
- **Menu du Gérant** : il garde ses entrées actuelles (tableau de bord, boîte de réception, logements et fiches, propriétaires, autonomie) et reçoit les 10 groupes et 27 entrées de la section « Back-office » du cahier des charges.
  - `navigation.ts` ne connaît aujourd'hui que des liens simples : y ajouter des groupes, avec leurs tests (`navigation.test.ts`).
- **Le menu n'affiche que ce que la personne peut ouvrir.** Une entrée dont le module arrive à un lot suivant mène à une page « Bientôt ».
- **Notifications du Gérant** : la cloche de Premium a été retirée avec lui. Les notifications de la gestion se construisent à neuf (table `notification`, lot G2).
- **Mobile d'abord** pour l'équipe et les voyageurs : zoom jamais bloqué, contrastes d'au moins 4,5, libellés en français avec accents, statuts traduits dans `libelles.ts`.
- **L'app équipe** a son propre manifeste et un service worker limité à son adresse (par exemple `/equipe/`). Le manifeste du site (`src/app/manifest.ts`) reste celui de l'espace du Gérant.
- **En-têtes de sécurité** (`next.config.ts`, `SECURITY.md` §5), actifs en production seulement :
  - Une photo du stockage, une carte, une vidéo ou la caméra peuvent marcher en local et casser en ligne.
  - Pour les photos, utilise `<input type="file" accept="image/*" capture>`.
  - Toute ouverture de la politique de sécurité du contenu (CSP) se note dans `SECURITY.md` §5.
- **Une seule source pour chaque chiffre** : un indicateur est calculé à un seul endroit et réutilisé partout.
- **Version améliorée d'emblée** : chaque module suit la colonne « Amélioration » du cahier des charges et évite les incohérences (codes I et U) du référentiel.
- **Nouvelles pages publiques** (catalogue, fiche logement, demande de réservation) : invisibles sur le site en ligne tant que le Gérant ne les a pas validées.
  - Elles sont coupées par une variable, comme `CHAT_PROSPECTION_ACTIF` : page introuvable tant qu'elle ne vaut pas `true`.
  - Elles sont aussi absentes des liens et de `sitemap.ts`.
  - Décision du 25/09/2026 : le parcours voyageur reste caché tant que la réservation n'existe pas.
- **Pages légales et accueil** : `/confidentialite` a été réécrite pour F&T seul (modèle, « [À COMPLÉTER] » là où il manque une information du Gérant). L'accueil F&T (étape 3b) attend toujours du vrai contenu du Gérant.

## Automatisations et IA

- **Rien ne part sans clic par défaut**, comme pour l'assistant.
  - Une automatisation prépare un brouillon à valider.
  - L'envoi sans clic se règle automatisation par automatisation. Le tableau de bord le signale, comme il le fait déjà pour les tâches de l'assistant qui ne sont pas au niveau « Propose ».
  - Le bouton « Tout remettre en « Propose » » les couvre aussi.
- **L'IA voyageurs est une mission de plus du noyau existant** (`src/lib/agent/missions/`), avec ses garde-fous : message traité comme une donnée, fiches chargées par le code, codes et données bancaires masqués, journal. Ni second noyau, ni second fournisseur d'IA.
- **Autonomie de l'IA voyageurs** : elle ne passe au niveau « Agit seul » qu'après les seuils du cahier d'origine, soit 95 % de réponses validées sans correction sur les 50 derniers cas.
- **« Mode Tranquille »** : il n'est construit que sur décision explicite du Gérant, et « Tout remettre en « Propose » » le coupe.
- **Instructions réglables par le Gérant** : elles s'ajoutent au prompt de la mission, sans jamais remplacer le prompt système ni les garde-fous.
- Sans `ANTHROPIC_API_KEY`, le mode démonstration existant s'applique : aucun brouillon simulé.

## Prises vers les services externes

Une prise par service : canaux (Airbnb, Booking), paiement, e-mail, WhatsApp, serrures, facturation électronique, données de marché.

- Chacune est une interface dans `src/lib/adapters/<prise>/`. Le dossier `pms/` prévu par `CLAUDE.md` devient la prise canaux.
- Chacune a aujourd'hui un adaptateur « manuel ».
- Brancher le vrai fournisseur plus tard revient à écrire un nouvel adaptateur, sans toucher au reste.
- Tout nouveau compte ou service payant : demande d'abord au Gérant.

## À garder en tête

- **Vercel** : l'offre gratuite est réservée à un usage non commercial.
- **Supabase** : la base de production gratuite ne reste active que grâce à la tâche quotidienne. L'offre gratuite n'a pas de sauvegarde automatique : Supabase conseille des exports réguliers, à prévoir au lot G8. Elle limite aussi le stockage de fichiers à 1 Go.
- **Photos** : compressées, dans un nouvel espace de stockage privé, avec types et taille limités au niveau de l'espace (`SECURITY.md` §4). L'ancien espace `request-attachments` (Premium, vide) n'est pas à réutiliser.
- Avant que F&T remplace GuestLucky au quotidien, reparle de l'hébergement avec le Gérant.
- Le passage de GuestLucky à F&T (import des données, quelques semaines en parallèle) vient après le branchement des canaux.

## Paragraphe ajouté à `CLAUDE.md` (lot G1, fait le 2026-09-27)

> **Chantier en cours : gestion locative F&T.**
> - Branche `gestion-locative` : F&T seul. `master` fait tourner Premium en ligne : on n'y fusionne rien.
> - Reprise améliorée de GuestLucky, pour F&T seulement : Premium est séparé depuis le 2026-09-27.
> - Avant toute tâche de ce chantier, lire `docs/gestion-locative/LISEZ-MOI.md`, puis `regles-gestion-locative.md`.
> - Avancement : `docs/gestion-locative/plan-gestion-locative.md`.
> - Quand le Gérant écrit « lot suivant » ou « reprends la gestion locative » (toujours les lots G1 à G8, jamais L0 à L5 ni A à F) : repérer le premier lot qui a encore des cases vides, dire ce qui est fait et ce qui reste, présenter la suite et attendre son accord.
