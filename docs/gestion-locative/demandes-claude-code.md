# Demandes à coller dans Claude Code

Ce fichier est pour toi. Au départ, tu n'as besoin que du premier message : la suite se fait en répondant à Claude Code.

## Comment ça se passe

1. Ouvre Claude Code sur ton projet (le dossier qui contient `CLAUDE.md`, chez toi « Nouveau dossier »), dans une nouvelle conversation.
2. Colle le premier message ci-dessous.
3. Claude Code lit ce dossier, te fait un état des lieux court, puis te pose les premières questions une par une (où construire sans toucher au site en ligne, comment ton équipe et tes propriétaires accéderont à leur espace…). Réponds-lui.
4. Ensuite, pour chaque lot, il te présente son plan. Tu dis « oui » ou tu demandes un changement. Il construit, teste, puis te donne 3 à 5 vérifications à faire.
5. Quand tout est bon, ouvre une nouvelle conversation et écris « lot suivant ».

Il y a 8 lots (G1 à G8). Il doit s'arrêter et te demander ton accord avant tout ce qui touche au site en ligne, à Premium, à ton argent ou à tes données.

## Premier message

```
Nouveau chantier : la gestion locative F&T, une reprise améliorée de GuestLucky.
Tout est dans docs/gestion-locative/ : lis LISEZ-MOI.md, regles-gestion-locative.md,
puis plan-gestion-locative.md.

Sans rien modifier, fais-moi un état des lieux simple :
1. ce qui existe déjà dans le site et qui servira à ce chantier ;
2. ce qui, dans ce dossier, contredit CLAUDE.md, DECISIONS.md, SECURITY.md,
   les deux cahiers des charges de l'assistant ou le code, s'il y a quelque chose ;
3. la liste des décisions à prendre avant de commencer.

Fais court et sans jargon : les décisions, on les prendra une par une.
Ensuite, présente-moi le plan du lot G1 et attends mon accord.
```

## Reprendre le chantier

Dans une nouvelle conversation, que le lot soit fini ou non : après une pause, un redémarrage de l'ordinateur, ou quand la conversation devient très longue.

```
Reprends le chantier gestion locative F&T. Lis docs/gestion-locative/LISEZ-MOI.md et
regles-gestion-locative.md, puis regarde dans plan-gestion-locative.md ce qui est coché.
Dis-moi où on en est et ce que tu proposes de faire maintenant, puis attends mon accord.
```

Quand un lot est validé, « lot suivant » suffit.

## Les règles d'or

- **Un lot à la fois.** Attends qu'il ait fini avant de passer au suivant.
- **Lis son plan avant de dire oui.** Si un mot t'échappe, demande-lui de l'expliquer.
- **Fais les vérifications qu'il te donne**, sur la version de travail, jamais sur tes vraies données.
- **Une nouvelle conversation par lot.** Claude Code travaille mieux sans tout l'historique du lot précédent.

## Demandes utiles à tout moment

**Explique**
```
Explique-moi ce que tu viens de faire, sans jargon, et comment je le vérifie.
```

**Problème**
```
Ça ne marche pas : [décris ce que tu vois]. Cherche la cause, explique-la-moi simplement
et propose une correction avant de l'appliquer.
```

**Retour arrière**
```
Reviens à la dernière version qui marchait, sans perdre les lots déjà validés.
Si la base de données a changé depuis, prépare aussi l'annulation de ces changements.
Explique-moi d'abord ce que tu vas annuler.
```

**Point d'avancement**
```
Fais le point sur le chantier gestion locative : lots finis, en cours et restants,
et ce qui bloque.
```

**Nouvelle idée**
```
J'ai une idée : [décris-la]. Dis-moi où elle s'intègre dans le cahier des charges et le plan,
ce qu'elle change et combien de temps elle ajoute, avant de la noter.
```

**Mise en ligne d'un lot validé**
```
Prépare la mise en ligne du lot validé. Liste-moi les changements de base de données
à faire en production, ce qui va changer sur le site, et ce que tu vérifieras ensuite.
Attends mon accord avant de toucher à la production.
```

## Plus tard : les branchements

Quand tu décideras de brancher un service (Airbnb et Booking, paiements, e-mails, WhatsApp, serrures) :

```
Je veux brancher [nom du service]. Relis la section « Connecteurs » du cahier des charges
de la gestion locative. Dis-moi ce qu'il faut (compte, coût, clés), les étapes,
et ce qui change dans F&T, avant de toucher au code.
Ne me demande jamais de coller une clé dans la conversation : dis-moi où la saisir.
```
