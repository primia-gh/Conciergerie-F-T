# DATABASE.md — Schéma de données (Conciergerie F&T)

**Moteur :** PostgreSQL (Supabase) · **Schéma :** Drizzle (`src/server/db/schema.ts`, la source) ·
**Sécurité :** règles d'accès (RLS) sur toutes les tables.

Depuis la séparation d'avec Premium (2026-09-27), la base ne contient que F&T. Noms de table en
français, à l'identique du cahier des charges. Contexte et raisons : `DECISIONS.md`.

## Migrations

| N° | Contenu |
|---|---|
| `0000_socle` | Tables et énumérations de F&T (générées par drizzle-kit, sauf la ligne sur `auth.users`) |
| `0001_socle_securite` | `current_app_role()`, profil créé à chaque nouveau compte (`en_attente`), règles d'accès de chaque table, journal en écriture seule, `updated_at` tenu par la base |
| `0002_donnees_depart` | Tâches réglables de l'assistant (toutes à « Propose ») et fiche offre F&T validée |

Appliquées sur `concierge-app-dev` (base de travail) le 2026-09-27. Aucune base de production F&T
pour l'instant. Procédure, numérotation et pièges : `docs/exploitation-agent.md`.

## Tables

| Table | Rôle | Points d'attention |
|---|---|---|
| `profiles` | Compte connecté (le Gérant) | `role` : `admin` ou `en_attente`. Créé par le déclencheur `handle_new_user` ; chacun lit sa ligne, seul l'admin modifie |
| `proprietaire` | Propriétaire, prospect ou client | Même table, seul `statut` change (`prospect`, `en_discussion`, `client`, `perdu`) |
| `bien_prospect` | Bien d'un prospect (qualification) | Alimenté par le formulaire d'estimation et le chat de prospection |
| `logement` | Un logement géré | `statut` : `inactif` (défaut) ou `actif` = **activé pour l'assistant** (fiche complète). L'archivage sera une autre colonne. Suppression refusée s'il a des séjours, incidents ou ménages |
| `fiche_connaissance` | Ce que l'assistant a le droit de dire | `logement_id` nul = fiche générale (`offre_ft`). **Versionnée, jamais modifiée en place**. Unicité par section et version. Sections : `src/lib/agent/fiches-modele.ts` |
| `secret_logement` | Codes d'accès chiffrés | Jamais lue par l'assistant. Chiffrement pas encore écrit (lot G6) |
| `reservation`, `voyageur` | Séjours et voyageurs | Créées, vides : lot G4 |
| `incident`, `menage`, `prestataire` | Terrain | Créées, vides : lots G3 et G5 |
| `lien_acces` | Accès par lien personnel | Créée, vide ; à compléter au lot G2 (jeton haché, révocation, séjour) |
| `demande` | Boîte de réception du Gérant | `statut` : `nouveau`, `brouillon_pret`, `valide`, `corrige`, `escalade`. `traite_le` non nul = clôturée. Le message y est **déjà masqué** de toute donnée bancaire |
| `message_agent` | Messages du chat de prospection (et plus tard des séjours) | Auteur : `voyageur`, `agent`, `gerant`, `proprietaire` |
| `rendez_vous` | Rendez-vous proposés aux prospects | |
| `regle` | Tâches réglables de l'assistant et leur autonomie | Unique par `(domaine, tache)`. `niveau_autonomie` : `propose`, `agit_apres_validation`, `agit_seul` |
| `action` | Le journal | **Écriture seule imposée par un déclencheur** (aucun update, delete ni truncate, même avec la clé de service). Lecture par l'admin seulement. Jamais de nom, téléphone, e-mail ni adresse IP |

## Règles d'accès

Toutes les tables ont la RLS activée. Tables de F&T : une seule règle, réservée à l'admin
(`current_app_role() = 'admin'`) ; `action` n'a qu'une règle de lecture. `profiles` : lecture de sa
propre ligne, modification par l'admin seul, aucune création par l'API. Les traitements sans session
passent par la clé de service côté serveur, avec leur propre contrôle (`DECISIONS.md`).

Audits rejouables après chaque migration : `test/securite/rls-audit.sql` (17/17 le 2026-09-27),
`journal-immuable.sql` (5/5), `droits-utilisateurs.sql` (25/25).

## Conventions

- Clés primaires en `uuid` (`gen_random_uuid()`).
- Horodatages en `timestamptz` ; `created_at` partout, `updated_at` tenu par un déclencheur.
- Montants en `numeric(10,2)`, en euros ; tout calcul se fait en centimes entiers dans le code.
- Dates de séjour en `date`, le jour de départ exclu (comme l'iCal).
- On archive, on ne supprime pas ; aucune suppression de données sans confirmation du Gérant.
- Données fictives et comptes de test : dans un script à part (`src/server/db/seed-dev-accounts.sql`),
  jamais dans une migration numérotée.
