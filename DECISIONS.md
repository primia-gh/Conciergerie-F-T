# DECISIONS.md — Journal des décisions (Conciergerie F&T)

Les décisions non évidentes, avec leur contexte et leur raison, pour qu'un choix qui semble étrange
en lisant le code ait sa réponse ici. Depuis la séparation d'avec Conciergerie Premium
(2026-09-27), ce dépôt (branche `gestion-locative`) ne concerne que F&T. Les décisions propres à
Premium restent dans le `DECISIONS.md` de la branche `master`.

---

# Séparation des deux activités (2026-09-27)

## Premium reste en ligne à part ; F&T devient un site distinct

**Contexte** : le Gérant veut reprendre tout le fonctionnement de GuestLucky (gestion locative de
ses 8 logements F&T), en version améliorée : dossier `docs/gestion-locative/`. La cohabitation avec
Premium sur un même site et une même base aurait pesé sur chaque lot : un seul type de compte, une
cloche commune, des migrations seulement additives sur une base partagée, et une faille côté Premium
qui exposerait les données F&T (voyageurs, propriétaires).

**Décision du Gérant** : Premium continue tel quel sur `master`, pour ses clients, sans nouveau
développement. F&T devient un site distinct, construit sur la branche `gestion-locative` à partir du
code existant : ce qui sert F&T est gardé (assistant, garde-fous, fiches, logements, prospects,
pages F&T), tout ce qui est propre à Premium est retiré. La décision du 2026-09-17 (« les deux
coexistent sur le même site ») est remplacée.

**Conséquences** :
- La base `concierge-app-dev` est réaffectée à F&T (données de test seulement) : Premium n'a plus de
  base d'essai.
- Les migrations de F&T repartent de zéro (`0000_socle` à `0002_donnees_depart`) : aucune table de
  Premium. L'historique des anciennes migrations reste sur `master`.
- **Reste à décider à la mise en service de F&T** : sa base de production (limite de deux projets
  gratuits chez Supabase) et son adresse (le projet Vercel et le dépôt s'appellent
  `conciergerie-f-t` mais servent Premium).

## Verrous d'écriture (0027) appliqués en production Premium

**Décision du Gérant (2026-09-27)** : appliquer `0027` en production sans attendre, car un compte
client pouvait s'y donner le rôle admin. Contrôles rejoués : droits 15/15, journal 5/5, RLS 16/16.
Détail sur `master`.

## Un seul thème : « Nuit en forêt »

**Décision** : tout le site prend le thème F&T « Nuit en forêt » choisi par le Gérant le 2026-09-25
(vert nuit #1B241E, crème #F3EDE2, terre cuite claire #E3A07A, Fraunces + Karla) : pages publiques,
connexion, espace du Gérant, liens envoyés aux voyageurs et aux propriétaires. « Marine & or »
(Premium) disparaît de F&T. Aucune photo de banque d'images : les visuels de F&T seront de vraies
photos des logements. Contrastes du texte ≥ 4,5.

## Deux rôles : le Gérant, et « en attente »

**Contexte** : Premium avait quatre rôles (client, concierge, admin, partenaire) et une inscription
publique.

**Décision** : `admin` (le Gérant) et `en_attente` (tout autre compte, sans aucun accès). Plus
d'inscription publique. L'équipe, les propriétaires et les voyageurs passent par des liens
personnels (voir « Accès » plus bas). **Pourquoi `en_attente`** : Supabase laisse créer un compte
par son API même sans page d'inscription ; ce compte naît sans droit, et la base refuse qu'il se
donne un rôle (profil modifiable par l'admin seul, création uniquement par le déclencheur).

---

# Décisions de départ du chantier gestion locative (lot G1, 2026-09-27)

Le Gérant a demandé de « reprendre intégralement le système de GuestLucky, amélioré » et d'appliquer
le plan sans redemander le plan de chaque lot. Les décisions ci-dessous sont les recommandations du
dossier `docs/gestion-locative/`, retenues par défaut : chacune peut être changée par le Gérant.

1. **Base de travail** : `concierge-app-dev` (active, rien à installer ; Docker n'est pas installé).
   Elle se remet en pause après une semaine sans activité : il suffit de la relancer.
2. **Accès des personnes autres que le Gérant** : liens personnels, vérifiés côté serveur,
   réutilisables, révocables et qui expirent (jeton haché en base), un par membre de l'équipe, par
   propriétaire et par séjour. Un vrai compte seulement le jour où un gestionnaire ou un comptable
   doit travailler dans la gestion. **Pourquoi réutilisable** : sur iPhone, l'app installée ne
   partage pas les cookies de Safari ; un lien à usage unique obligerait à renvoyer un lien à chaque
   ouverture.
3. **Données bancaires** : rien n'est enregistré pour l'instant. La fiche d'un propriétaire note
   « IBAN reçu » et les 4 derniers caractères. Le chiffrement de l'IBAN sera proposé au Gérant au
   lot G7 (relevés), s'il en a besoin ; `/confidentialite` et `SECURITY.md` seront mis à jour avant
   le premier IBAN enregistré.
4. **Décisions de l'assistant que ce chantier rouvre** (elles découlent de la demande du Gérant) :
   réservations, calendrier et prix gérés dans F&T, avec import iCal en attendant le partenaire
   canaux (au lieu de l'ADR-1 du cahier d'origine) ; règles de prix avec plancher et plafond ;
   photos de ménage et d'incident ; codes d'accès chiffrés, affichés dans l'espace voyageur
   seulement si la réservation est confirmée, le lien vérifié et la fenêtre ouverte (règle non
   négociable inchangée) ; traduction du livret ; liens réutilisables et révocables.
5. **Envoi de messages par le site** (nouveau : jusqu'ici l'application n'envoyait rien) : les
   automatisations, l'IA voyageurs et les relevés préparent un **brouillon à valider** par défaut ;
   l'envoi sans clic se règle automatisation par automatisation, et « Tout remettre en « Propose » »
   le coupe. Sans service d'e-mail branché, rien n'est simulé : l'envoi est ignoré et journalisé.
6. **Ton** : vouvoiement par défaut (cahier d'origine : « tutoiement jamais »). Le réglage du ton
   prévu par le cahier de la gestion ne changera cela que sur décision du Gérant.
7. **Adresses des écrans** : sous `/admin/…` (par exemple `/admin/reservations`,
   `/admin/calendrier`), sans préfixe `ft` puisque le site n'a plus qu'une activité.
8. **Tâches fréquentes** (import iCal, automatisations, rappels) : Supabase Cron (`pg_cron` et
   `pg_net`) appelle une route protégée par `CRON_SECRET`, rangé dans le coffre de Supabase (Vault),
   jamais dans une migration. Gratuit, contrairement à l'offre payante de Vercel. Mis en place au
   lot qui en a besoin (G4).
9. **Toutes les tâches de l'assistant démarrent à « Propose »** dans la nouvelle base, y compris la
   relance à 48 h et la réponse du chat de prospection (au lieu de « Agit seul » dans l'ancienne
   base). La relance ne part plus si sa règle est absente.

---

# Socle technique

## Drizzle pour le schéma, Supabase JS pour les requêtes

Drizzle définit le schéma et génère les migrations ; aucune requête applicative ne passe par le
client Drizzle, qui exigerait le mot de passe direct de la base et contournerait la RLS. Toutes les
lectures et écritures utilisent `@supabase/ssr`. Jamais `drizzle-kit push` ni `migrate` : ils
sauteraient les migrations écrites à la main (règles d'accès, déclencheurs).

## Contrôle d'accès en double couche

Chaque action serveur commence par `assertRole("admin")` et chaque table a des règles d'accès (RLS)
refusant tout par défaut. Un oubli dans une couche ne suffit pas à exposer des données. Toute
nouvelle table reçoit ses règles avant d'être considérée faite, et entre dans
`test/securite/rls-audit.sql`.

## Clé de service : interdite par défaut, exceptions documentées

La clé de service contourne la RLS. Elle n'est permise qu'avec un contrôle applicatif écrit ici :

| Usage | Contrôle |
|---|---|
| Assistant du Gérant et boîte de réception (`src/lib/agent/`, `src/server/agent/boite.ts`) | Uniquement après `assertRole("admin")` ; un test échoue si une action est ajoutée sans (`securite-roles.test.ts`) |
| Journal (`src/lib/agent/journal.ts`) | Insertion seule ; la base refuse toute modification (déclencheur) |
| Tâche planifiée `/api/cron/relances` | Jeton `CRON_SECRET` exigé ; n'agit que si la tâche est réglée sur « Agit seul » |
| Guide voyageur `/guide/[id]` | Ne lit jamais `secret_logement` ; un seul logement, identifiant UUID, statut `actif` ; `masquerCodes` sur chaque section |
| Portail propriétaire `/proprietaire/[id]` | Ne lit jamais `proprietaire.notes` ; un seul propriétaire ; aucune donnée de réservation |
| Chat public de prospection (`src/server/agent/chat.ts`) | **Régularisé le 2026-09-27.** Coupé par défaut (`CHAT_PROSPECTION_ACTIF`), garde dans l'action ; limite de débit ; ne lit que la fiche offre et la conversation en cours ; n'écrit que le prospect, son bien et ses messages |
| Formulaire d'estimation (`src/server/agent/estimation.ts`) | **Régularisé le 2026-09-27.** Champ piège, délai minimum, limite de débit ; n'écrit qu'un prospect, son bien et une ligne de journal ; ne lit rien |

Limite commune aux deux actions publiques : la limite de débit est en mémoire, donc contournable sur
Vercel (`SECURITY.md` §6). Avant toute nouvelle action publique qui écrit en base : un plafond
vérifié en base, ou un signalement au Gérant avant la mise en ligne. Les accès par lien de la
gestion locative suivront cette règle, chacun avec son test (jeton absent, expiré ou révoqué refusé
sans lecture ni écriture).

## Verrouillage optimiste plutôt que transactions

Les mises à jour critiques portent l'état attendu dans leur condition (ex. `.is("traite_le", null)`
pour clôturer une demande) et vérifient qu'une ligne a bien été modifiée : deux clics ou deux
onglets ne peuvent pas traiter deux fois la même chose.

## CSP : `unsafe-inline` plutôt qu'un nonce

Testée en conditions réelles, la CSP à nonce recommandée par Next.js bloquait tous les scripts du
framework. Repli documenté (`SECURITY.md` §5), à durcir plus tard.

## Date de mise à jour tenue par la base

Un déclencheur remplit `updated_at` à chaque modification, sur chaque table qui en a une : le site
n'a plus à y penser.

## Suppression d'un logement : refusée s'il a un historique

Un séjour, un incident ou un ménage empêchent la suppression de leur logement (clé étrangère en
« restrict ») : on archive, on ne supprime pas.

---

# Assistant du Gérant

Contexte : `docs/cahier-des-charges-v2.md`.

## Assistant d'abord, agent autonome plus tard

L'assistant prépare un brouillon, le Gérant l'envoie lui-même. L'autonomie se mérite tâche par tâche
(95 % de brouillons validés sans correction sur les 50 derniers cas) et n'est pas activée.

## Une seule activité, plus de colonne `activite` (2026-09-27)

La colonne `activite` (`ft` / `premium` / `commun`) séparait les fiches, règles, messages, demandes
et lignes de journal des deux activités. Avec F&T seul, elle est retirée du schéma et du code ; les
tests de lecture croisée portent désormais sur les logements, les secrets et la saisie.

## Les fiches sont chargées par le code, pas lues par le modèle

Le code charge les fiches générales et, au besoin, celles d'un seul logement ; le modèle n'a que
`proposer_reponse` et `escalader`. Il ne peut donc pas être amené à lire la fiche d'un autre
logement, et un second contrôle côté code écarte toute fiche hors périmètre.

## Codes d'accès : hors des fiches, masqués avant le modèle, filtrés en sortie

Trois couches : l'éditeur de fiches avertit quand une ligne ressemble à un code ; une telle ligne
est masquée avant le modèle ; un brouillon qui contient un code est retiré et remplacé par une
escalade. Le mot de passe wifi est traité comme un code : question ouverte (voir plus bas).

## Données bancaires : masquées à l'entrée, avec clé de contrôle

Cartes (clé de Luhn) et IBAN (modulo 97) sont remplacés par un repère avant l'enregistrement et
avant le modèle. La clé de contrôle évite de masquer les numéros ordinaires.

## Journal en écriture seule imposé par la base

Un déclencheur refuse `update`, `delete` et `truncate` sur `action`, même pour la clé de service.
Un effacement RGPD à la demande d'une personne devra le désactiver le temps de l'opération. On n'y
écrit que des identifiants et des faits, jamais un nom, un téléphone, un e-mail ni une adresse IP.

## Fiches : une ligne par version, jamais de mise à jour en place

Chaque modification ou restauration crée une nouvelle version ; l'unicité par section et version
fait échouer un enregistrement simultané au lieu de le dupliquer.

## Chat public de prospection coupé par défaut

Chaque message appelle un modèle payant et la limite de débit est en mémoire : `CHAT_PROSPECTION_ACTIF`
doit valoir exactement `true`, garde dans l'action serveur elle-même.

## « Tout remettre en « Propose » »

Le bouton unique du cahier des charges : il ne touche que les tâches actives au-dessus de
« Propose », crée une nouvelle version de chaque règle et écrit une ligne de journal par tâche.

## Formulaires qui gardent la saisie

Les formulaires du Gérant s'envoient par `envoyerSansVider` plutôt que par l'attribut `action`, que
React vide même quand l'action renvoie une erreur (un message collé était perdu).

---

# Questions ouvertes (à poser au Gérant le moment venu)

- Base de production et adresse du site F&T (à la mise en service).
- Mot de passe wifi : dans le livret (visible des voyageurs) ou traité comme un code ?
- Informations légales des pages du site et des factures (raison sociale, SIRET, adresse…).
- Champs du formulaire de pré-check-in (lot G6).
- « Mode Tranquille » (messages envoyés sans clic) : seulement sur décision explicite.
- Serveur MCP pour piloter F&T depuis un assistant externe (lot G8, optionnel).
