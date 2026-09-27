# Conciergerie F&T

Site et outil de gestion de Conciergerie F&T, conciergerie de location courte durée : site public
pour les propriétaires, espace du Gérant (assistant, fiches, logements, prospects) et, en cours de
construction, la gestion locative complète qui remplacera GuestLucky.

> Cette branche (`gestion-locative`) ne contient que F&T. Conciergerie Premium, l'autre activité du
> Gérant, reste en ligne sur la branche `master` (décision du 2026-09-27, `DECISIONS.md`).

## Documentation

| Document | Contenu |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Consignes de travail, état d'avancement |
| [docs/gestion-locative/](docs/gestion-locative/LISEZ-MOI.md) | Chantier en cours : cahier des charges, plan (lots G1 à G8), règles |
| [DECISIONS.md](DECISIONS.md) | Décisions et leurs raisons |
| [SECURITY.md](SECURITY.md) | Modèle de sécurité et limites connues |
| [DATABASE.md](DATABASE.md) | Tables, migrations, règles d'accès |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Organisation du code |
| [docs/exploitation-agent.md](docs/exploitation-agent.md) | Variables, tests, migrations, retour arrière |
| [docs/cahier-des-charges.md](docs/cahier-des-charges.md), [v2](docs/cahier-des-charges-v2.md) | Cahiers des charges de l'assistant |

## Stack

Next.js 16 (App Router, TypeScript) · Tailwind CSS · Supabase (Postgres, Auth) · Drizzle (schéma et
migrations) · API Anthropic (côté serveur) · Resend (e-mails, pas encore branché) · Vercel.

## Démarrage

```bash
npm install
cp .env.example .env.local   # puis renseigner les valeurs (jamais commiter .env.local)
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000). `.env.local` doit pointer vers la base de
travail (`concierge-app-dev`), **jamais vers une base de production**.

## Scripts

| Commande | Effet |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production (arrêter le serveur de dev avant) |
| `npm run start` | Sert le build de production |
| `npm run lint` | Qualité du code |
| `npm test` | Tests automatiques (modèle simulé, gratuits) |
| `npm run eval:securite` | Évalue le vrai modèle contre 15 manipulations (coûte quelques centimes, exige `ANTHROPIC_API_KEY`) |

## Comptes de test (base de travail uniquement)

`src/server/db/seed-dev-accounts.sql` crée 2 comptes pré-confirmés. Mot de passe : celui écrit dans
ce fichier. À exécuter uniquement sur la base de travail, jamais en production.

| E-mail | Rôle |
|---|---|
| dev-admin@example.invalid | admin (le Gérant) |
| dev-attente@example.invalid | en_attente (aucun accès) |

## Contribution

Commits atomiques, préfixés (`feat:`, `fix:`, `docs:`, `test:`…). Rien n'est déclaré terminé sans
être réellement fonctionnel, testé et documenté.
