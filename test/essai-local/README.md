# Banc d'essai local (sans Supabase)

Créé le 2026-12-30 : la base de dev Supabase est en pause (limite de deux projets
gratuits) et on ne teste jamais sur la production. Ce banc fait tourner le site sur
un Postgres ordinaire, avec les **vraies migrations** et les **vraies règles d'accès**.
Il ne contient que des données fictives et un secret sans valeur.

Ce qui est réel : la base, les migrations, les règles d'accès par ligne, PostgREST
(le même outil que Supabase utilise pour exposer la base), le site, le navigateur.
Ce qui est imité par `passerelle.js` : la connexion (un seul compte, le Gérant
d'essai) et le dépôt de photos (en mémoire). La lecture d'un vrai lien Airbnb ou
Booking n'est pas couverte.

## Mise en route

Il faut Postgres 16, PostgREST 12 (binaire sur github.com/PostgREST/postgrest/releases) et Node.

```bash
# 1. Une base vide, puis le socle, les migrations dans l'ordre, puis les droits et le compte d'essai
createdb essai
psql -d essai -v ON_ERROR_STOP=1 -f test/essai-local/socle-supabase.sql
for f in $(ls src/server/db/migrations/*.sql | sort); do psql -d essai -v ON_ERROR_STOP=1 -q -f "$f"; done
psql -d essai -v ON_ERROR_STOP=1 -f test/essai-local/apres-migrations.sql

# 2. Les audits de la base
psql -d essai -f test/securite/rls-audit.sql          # tout doit être « OK »
psql -d essai -f test/securite/journal-immuable.sql   # se termine par « RESULTAT : … (ok) »
psql -d essai -f test/securite/gestion-regles.sql     # idem

# 3. PostgREST (adapter l'adresse de la base dans postgrest.conf) et la passerelle
postgrest test/essai-local/postgrest.conf &
node test/essai-local/passerelle.js &

# 4. Le site, branché sur la passerelle
node test/essai-local/jetons.js    # affiche les deux clés d'essai (anon, service)
NEXT_PUBLIC_APP_URL=http://localhost:3000 NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321 \
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon> SUPABASE_SERVICE_ROLE_KEY=<service> npm run dev
```

Connexion : `gerant@exemple.fr` / `essai-local`.

## Scénario

`scenarios/etape-1.js` à `etape-4.js` (Playwright, à lancer dans l'ordre depuis la
racine du projet, sur une base neuve) : connexion et ouverture de chaque écran ;
logement, tarifs, photo, prestataire, réservations, calendrier, ménages ; page du
prestataire sur téléphone, incidents, pilotage, stocks ; facturation jusqu'à la
facture numérotée. L'étape 3 lit le jeton du prestataire dans la base : remplacer la
valeur de `JETON` en tête du fichier par `select jeton from prestataire`.
Chaque étape affiche `OK` ou `ECHEC` ; toutes passaient le 2026-12-30.

## Démonstration du site

Les captures de `/demo` se refont depuis ce banc : voir `demo/README.md`.
