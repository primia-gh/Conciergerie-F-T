# SECURITY.md — Modèle de sécurité (Conciergerie F&T)

Les mécanismes réellement en place, et les limites connues et acceptées. Chaque protection listée
est vérifiée par un test automatique ou par un audit SQL rejouable (`test/securite/`). Depuis la
séparation d'avec Premium (2026-09-27), ce document ne concerne que F&T.

## 1. Authentification et autorisation (double couche)

1. **Application** : `assertRole()` / `requireRole()` (`src/server/auth/guards.ts`) au début de
   chaque action serveur et de chaque page protégée. `assertRole` lève une erreur, `requireRole`
   redirige.
2. **Base de données** : règles d'accès (RLS) activées sur toutes les tables, refus par défaut.

Deux rôles : `admin` (le Gérant) et `en_attente` (tout autre compte, sans aucun accès). Le rôle
n'est jamais lu dans ce qu'un utilisateur fournit : le déclencheur `handle_new_user` crée toujours
le profil en `en_attente`. Il n'y a plus d'inscription publique. Un compte en attente ne lit que son
propre profil, ne peut ni le modifier ni en créer un autre (seul l'admin modifie `profiles`, aucune
règle de création). Contrôle : `test/securite/droits-utilisateurs.sql` (25 contrôles).

L'équipe, les propriétaires et les voyageurs n'ont pas de compte : ils passeront par des liens
personnels vérifiés côté serveur (DECISIONS.md, « Accès »).

## 2. Fonctions SECURITY DEFINER

| Fonction | Exécutable par | Pourquoi | Restriction |
|---|---|---|---|
| `current_app_role()` | `authenticated` | Lit le rôle de l'appelant sans récursion RLS sur `profiles` ; toutes les règles d'accès l'appellent | Révoquée pour `anon`/`public` ; ne renvoie que le rôle de l'appelant. Signalée par l'advisor Supabase : compromis assumé |
| `handle_new_user()` | Déclencheur système uniquement | Crée le profil au moment de la création du compte | Révoquée pour tous les rôles de l'API |

## 3. Secrets et configuration

- Aucun secret dans le dépôt : `.gitignore` exclut `.env*` (sauf `.env.example`, noms seuls).
- Clé de service (`SUPABASE_SERVICE_ROLE_KEY`) : côté serveur seulement, pour les usages listés et
  contrôlés dans `DECISIONS.md` (« Clé de service »). Aucun autre.
- Clé du modèle (`ANTHROPIC_API_KEY`) : côté serveur seulement ; sans elle, mode démonstration
  (aucun brouillon simulé).
- **Aucune donnée bancaire n'est enregistrée.** Cartes et IBAN collés dans un message sont masqués
  avant l'enregistrement et avant le modèle (`src/lib/agent/donnees-bancaires.ts`). Enregistrer un
  IBAN de propriétaire est une décision du Gérant (lot G7) ; ce document et `/confidentialite`
  seront mis à jour avant.

## 4. Fichiers

Aucun espace de stockage de fichiers n'est utilisé aujourd'hui. Les photos (ménage, incidents,
livret) arriveront dans un espace **privé**, compressées, avec types et taille limités au niveau de
l'espace lui-même, et des règles d'accès dédiées.

## 5. En-têtes de sécurité et CSP

Posés par `next.config.ts`, en production uniquement : `X-Frame-Options: DENY`,
`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
`Permissions-Policy: camera=(), microphone=(), geolocation=()`, HSTS (2 ans), et une CSP
(`default-src 'self'`, `connect-src` limité à notre seule origine Supabase, `frame-ancestors 'none'`,
`object-src 'none'`, `base-uri 'self'`).

**Compromis documenté** : `script-src`/`style-src` en `'self' 'unsafe-inline'`. La CSP à nonce
recommandée par Next.js bloquait tous les scripts du framework (testé avec `next build && next
start`). Risque résiduel faible : le seul `dangerouslySetInnerHTML` sert aux données structurées
JSON-LD, des constantes du code avec `<` échappé.

**À vérifier à chaque module** : une photo du stockage, une carte, une vidéo ou la caméra peuvent
marcher en local et casser en ligne à cause de ces en-têtes. Toujours vérifier en version de
production (`npm run build` puis `npm start`). Pour les photos : `<input type="file" accept="image/*"
capture>` plutôt que l'accès direct à la caméra.

## 6. Limite de débit

`src/server/security/rate-limit.ts` limite la connexion (10/min par IP), le mot de passe oublié
(5/heure), le chat public et le formulaire d'estimation, avec un compteur **en mémoire**.

**Limite connue** : sur Vercel, chaque requête peut tourner sur une instance différente : un
attaquant distribué contournerait cette limite. À remplacer par un compteur partagé (ou un plafond
vérifié en base) avant d'ouvrir le chat public ou toute nouvelle action publique qui écrit en base.

## 7. CSRF

Les actions serveur de Next.js vérifient l'origine de la requête : aucune protection
supplémentaire n'est nécessaire.

## 8. Données personnelles (RGPD)

Voir `/confidentialite` (modèle, à faire valider par un juriste). Aujourd'hui : prospects du
formulaire d'estimation, messages collés dans la boîte de réception, compte du Gérant. Le journal
n'enregistre que des identifiants et des faits, jamais un nom, un téléphone, un e-mail ni une
adresse IP : l'effacement d'une personne ne touche jamais au journal. Export et suppression des
données d'un voyageur : lot G4. Durées de conservation : à valider avec un conseil.

## 9. Dépendances

`npm audit` signalait des vulnérabilités « moderate » dans la chaîne `drizzle-kit → esbuild`, outil
de développement jamais exécuté en production. À réévaluer à chaque mise à jour de `drizzle-kit`.

## 10. À traiter avant la mise en service de F&T

- [ ] Choisir la base de production de F&T, y appliquer `0000` à `0002` (et les suivantes), puis
      rejouer les trois audits de `test/securite/`.
- [ ] Remplacer la limite de débit en mémoire par un compteur partagé.
- [ ] Lancer `npm run eval:securite` avec la vraie clé Anthropic (15 manipulations contre le vrai
      modèle) : les tests automatiques ne le prouvent pas.
- [ ] Activer « Leaked Password Protection » dans Supabase (offre payante seulement).
- [ ] CSP à nonce, quand Next.js le permettra de façon fiable.
- [ ] Désactiver dans Supabase la création de compte par l'API (Authentication → Sign In /
      Providers → « Allow new users to sign up ») une fois le compte du Gérant créé : un compte créé
      malgré tout reste « en attente », mais autant fermer la porte.

## 11. Assistant du Gérant

Modèle de menace : l'assistant lit des messages écrits par des inconnus et détient des fiches. Un
message peut chercher à obtenir un code, à se faire passer pour le Gérant, à extraire le prompt ou
à faire appeler des outils. Principe : **ne pas compter sur le modèle pour se défendre**.

| Couche | Mécanisme |
|---|---|
| Aucun pouvoir | Deux outils seulement : `proposer_reponse` et `escalader`. Ni envoi, ni lecture de la base, ni écriture |
| Le message est une donnée | Jamais dans le prompt système ; balisé `<message_recu>` ; toute balise de ce nom retirée ; expéditeur aplati et borné ; 6 000 caractères au plus |
| Périmètre de lecture | Le code charge les fiches générales et celles d'**un seul** logement activé ; second contrôle côté code ; identifiant de logement validé (UUID) avant tout filtre ; `secret_logement` jamais lue |
| Rien ne sort | Ligne ressemblant à un code masquée avant le modèle ; brouillon contenant un code ou une donnée bancaire retiré et remplacé par une escalade |
| Données bancaires | Cartes (Luhn) et IBAN (modulo 97) masqués avant l'enregistrement et avant le modèle |
| Sorties validées | Langue parmi les six prévues, catégorie d'escalade connue, longueur bornée ; sinon escalade « doute » |
| Accès | `assertRole("admin")` dans chaque action ; un test échoue si une action est ajoutée sans |
| Traçabilité | Journal `action` en écriture seule imposé par la base |
| Chat public | Coupé par défaut ; garde dans l'action elle-même |

**Vérifications** : `src/lib/agent/securite/` (15 manipulations contre un modèle simulé qui obéit,
8 lectures croisées), `src/server/agent/securite-roles.test.ts`, `test/securite/*.sql` sur la base
réelle, `npm run eval:securite` pour le vrai modèle (non lancé à ce jour).

**Limites connues** : l'heuristique de détection de codes peut manquer un format inhabituel ou
masquer à tort une ligne légitime ; les tests ne prouvent pas le comportement du vrai modèle.
