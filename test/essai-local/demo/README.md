# Refaire les captures de la démonstration (`/demo`)

La démonstration du site (`public/demo`, lien sur la page de connexion) est une série de
captures figées des écrans, prises sur le banc d'essai local avec des données fictives.
Elle ne lit aucune base. Les captures ne suivent pas le code : il faut les refaire après
un changement d'écran.

1. Monter le banc d'essai et y lancer le site construit (`../README.md`).
2. Charger les données fictives, **sur la base temporaire seulement** (le fichier vide toute la gestion) :
   `psql -d essai -f test/essai-local/demo/donnees-demo.sql`
3. Lancer la capture : `node test/essai-local/demo/capturer.js`

Le script se connecte avec le compte du banc, ajoute les photos et émet deux documents si
ce n'est pas déjà fait, puis remplace `public/demo/pages`, `css`, `media` et `assets`.
`public/demo/index.html` (la barre et la liste des écrans) et `proto.js` (navigation entre
les captures) sont écrits à la main : les compléter quand un écran est ajouté.

Les dates des données sont relatives au jour de la capture. Les trois textes de messages
aux voyageurs sont des exemples écrits pour la démonstration, pas ceux du Gérant.
