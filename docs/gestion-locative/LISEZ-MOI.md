# Chantier « gestion locative F&T »

Ce dossier prépare le prochain chantier du site : reprendre tout le fonctionnement de GuestLucky, le logiciel de gestion locative utilisé aujourd'hui pour les 8 logements F&T, et l'améliorer. Il a été préparé le 27/09/2026 à partir d'une exploration de GuestLucky en lecture seule et des documents de ce dépôt.

`CLAUDE.md`, `DECISIONS.md`, `SECURITY.md` et `DATABASE.md` restent la référence technique. Les cahiers des charges de l'assistant aussi, sauf sur les points que ce chantier rouvre : ils sont listés dans `regles-gestion-locative.md` et ont été retenus au lot G1 (`DECISIONS.md`). Depuis le 2026-09-27, F&T est séparé de Premium : ce chantier se construit sur la branche `gestion-locative`, et Premium reste en ligne sur `master`, sans y toucher.

| Fichier | Pour qui | Contenu |
| --- | --- | --- |
| `regles-gestion-locative.md` | Claude Code | Règles du chantier adaptées à ce dépôt : ce qui existe déjà, correspondance entre objets et tables, décisions à prendre, façon de travailler |
| `plan-gestion-locative.md` | Les deux | Les 8 lots (G1 à G8), cochés au fil des validations du Gérant |
| `cahier-des-charges-gestion.md` | Les deux | Ce qu'il faut construire : menus, pages, 36 objets, rôles, prises, automatisations, améliorations |
| `referentiel-guestlucky.md` | Claude Code | GuestLucky en détail : champs, libellés, statuts, incohérences à ne pas reproduire. Gros fichier : chercher la section utile plutôt que tout lire |
| `demandes-claude-code.md` | Le Gérant | Le premier message à coller, et quelques demandes utiles |

Ordre de lecture pour Claude Code : ce fichier, `regles-gestion-locative.md`, puis `plan-gestion-locative.md`. Le cahier des charges et le référentiel se consultent au besoin.

Le cahier des charges et le référentiel sont des copies, au 27/09/2026, de deux documents tenus à jour ailleurs par le Gérant (« Structure F&T — cahier des charges » et « Référentiel fonctionnel GuestLucky »). Si le Gérant signale une version plus récente, c'est elle qui compte.
