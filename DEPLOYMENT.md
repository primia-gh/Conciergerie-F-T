# DEPLOYMENT.md — Mise en service de Conciergerie F&T

**Statut : F&T n'est pas encore en ligne.** Le site en ligne `conciergerie-f-t.vercel.app` sert
Conciergerie Premium, depuis la branche `master` et la base `concierge-app-prod`. F&T se construit
sur la branche `gestion-locative` avec la base de travail `concierge-app-dev`. GuestLucky reste
l'outil du quotidien jusqu'au branchement des canaux (Airbnb, Booking).

## Avant la mise en service (décisions du Gérant)

1. **Base de production de F&T** : l'offre gratuite de Supabase limite à deux projets actifs
   (aujourd'hui la production Premium et la base de travail). Soit une offre payante, soit libérer
   un emplacement (par exemple en travaillant sur une base installée sur l'ordinateur).
2. **Adresse du site** : nouveau projet Vercel pour F&T, ou Premium qui déménage. Un nom de domaine
   coûte une dizaine d'euros par an.
3. **Hébergement** : l'offre gratuite de Vercel est réservée à un usage non commercial ; la base
   gratuite de Supabase n'a pas de sauvegarde automatique.

## Étapes (une fois ces décisions prises)

1. Créer le projet Supabase de production de F&T ; y appliquer `src/server/db/migrations/0000` à la
   dernière, **dans l'ordre**, par `apply_migration` — jamais `drizzle-kit push` ni `migrate`, jamais
   `seed-dev-accounts.sql`, jamais les données de la base de travail.
2. Rejouer les trois audits de `test/securite/` et `get_advisors` (sécurité).
3. Créer le compte du Gérant (Supabase → Authentication → Add user), puis passer son rôle à `admin`
   en SQL ; désactiver ensuite la création de compte par l'API (SECURITY.md §10).
4. Authentication → URL Configuration : l'adresse du site en Site URL et Redirect URLs (`/**`).
5. Créer le projet Vercel (branche de production à décider), avec les variables ci-dessous, en
   **Production seulement** : aucune en Preview (les aperçus n'ont jamais les clés de production).
6. Vérifier en ligne : connexion, tableau de bord, boîte de réception, fiches ; en-têtes de sécurité.

## Variables d'environnement

| Variable | Rôle |
|---|---|
| `NEXT_PUBLIC_APP_URL` | Adresse du site |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Projet Supabase de production de F&T |
| `SUPABASE_SERVICE_ROLE_KEY` | Usages contrôlés listés dans `DECISIONS.md` |
| `ANTHROPIC_API_KEY` | Modèle de l'assistant (sans elle : mode démonstration) |
| `CRON_SECRET` | Protège les tâches planifiées (longue valeur aléatoire, à créer soi-même) |
| `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`, `GERANT_ALERT_EMAIL` | E-mails (pas encore branchés) |
| `CHAT_PROSPECTION_ACTIF` | Laisser vide tant que la limite de débit n'est pas partagée |

Ne jamais demander ni coller une clé dans une conversation : elle se saisit directement dans Vercel.

## Retour arrière

Vercel garde chaque déploiement : « Promote to Production » sur le précédent. Une migration ne se
défait pas d'un clic : elle doit donc toujours être additive, et partir en production avant le code
qui s'en sert.
