# ARCHITECTURE.md — Organisation du code (Conciergerie F&T)

## 1. Principes

- Un seul projet Next.js pour le site public, l'espace du Gérant, les liens personnels (voyageurs,
  propriétaires, équipe) et les fonctions serveur.
- Supabase pour la base (Postgres), l'authentification et, plus tard, les fichiers.
- Le modèle de langage est appelé côté serveur uniquement.
- Sécurité en double couche (§4) ; aucune donnée bancaire enregistrée.
- Les services externes (canaux Airbnb/Booking, paiement, e-mail, WhatsApp, serrures…) passent par
  des **prises** : une interface par service dans `src/lib/adapters/<prise>/`, avec aujourd'hui un
  adaptateur « manuel ». Brancher le vrai fournisseur = écrire un nouvel adaptateur.

## 2. Dossiers

| Dossier | Contenu |
|---|---|
| `src/app/(ft)/(site)/` | Site public : accueil (`/`), `/proprietaires` (offre, estimation) |
| `src/app/(ft)/guide/`, `(ft)/proprietaire/` | Liens envoyés aux voyageurs et aux propriétaires |
| `src/app/(admin)/admin/` | Espace du Gérant : tableau de bord, boîte de réception, fiches et logements, propriétaires, autonomie |
| `src/app/(auth)/` | Connexion, mot de passe oublié |
| `src/app/api/cron/` | Tâches planifiées (protégées par `CRON_SECRET`) |
| `src/components/espace/` | Cadre de l'espace du Gérant (barre, menu, libellés en français) |
| `src/components/ui/`, `components/site/` | Composants communs |
| `src/lib/agent/` | Noyau de l'assistant : boucle du modèle (`core.ts`), missions (`missions/`), fiches, garde-fous (codes, données bancaires), journal, règles |
| `src/lib/dates.ts` | Dates à l'heure de Paris, partout |
| `src/server/agent/` | Actions serveur du Gérant (boîte, fiches, prospects) et publiques (estimation, chat) |
| `src/server/auth/` | Session et gardes (`requireRole`, `assertRole`) |
| `src/server/db/` | `schema.ts` (source du schéma), `migrations/`, comptes de test |
| `src/proxy.ts`, `src/lib/supabase/middleware.ts` | Garde des routes (pages publiques listées dans `PUBLIC_PATHS`) |
| `test/securite/` | Audits SQL rejouables sur la base réelle |

## 3. Requêtes

Toujours le client Supabase (`@supabase/ssr`) : la session du Gérant passe par les règles d'accès.
Le client Drizzle ne sert qu'au schéma et aux migrations. La clé de service n'est utilisée que pour
les usages listés dans `DECISIONS.md`.

## 4. Contrôle d'accès

Deux couches indépendantes : `requireRole`/`assertRole` dans le code, et les règles d'accès (RLS)
dans la base. Rôles : `admin` (le Gérant) et `en_attente` (aucun accès). Les autres personnes
passent par des liens personnels vérifiés côté serveur (jeton, expiration, révocation), chaque
action par lien ayant son test.

## 5. Next.js 16

- `middleware.ts` s'appelle `proxy.ts` (export `proxy()`).
- `params`, `searchParams`, `cookies()`, `headers()` sont des `Promise` ; utiliser les types générés
  `PageProps<'/route'>` et `LayoutProps<'/route'>` (`npx next typegen`).
- `next lint` n'existe plus : `npm run lint` appelle `eslint`.
- Turbopack est le bundler par défaut.
- Lire la documentation de `node_modules/next/dist/docs/` avant d'écrire du code (`AGENTS.md`).
