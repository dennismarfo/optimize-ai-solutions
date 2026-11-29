# Carnet terrain

## Mode d'emploi

Ce carnet garde les observations vécues sur le terrain qui nourrissent les articles du blogue. L'agent de rédaction y cherche des entrées du bon profil et du bon thème, et les cite mot pour mot à la place d'une entrevue en direct. Dennis le tient à la main, l'agent le complète.

Règles d'anonymat (Loi 25) :

- Jamais de nom, d'entreprise, de ville précise ni de détail qui identifie quelqu'un.
- Le profil (`sites`, `bureau` ou `tous`) et un thème court servent à retrouver les bonnes entrées.
- `Utilisée dans` reçoit le slug de l'article. Une entrée peut servir deux fois au plus, jamais deux fois sous le même angle.
- Le dépôt est privé, mais le carnet doit rester anonyme comme s'il pouvait être lu par tous.

Format d'une entrée : un titre `### AAAA-MM-JJ · <profil> · <thème>`, puis les lignes `- Constat :`, `- Phrase entendue :`, `- Ce qu'on a recommandé :`, `- Ordre de grandeur (estimé par le client) :` et `- Utilisée dans :` (`(vide)` tant qu'aucun article ne s'en sert). Seul le Constat est obligatoire, les autres champs peuvent rester vides.

Les commandes `carnet-dispo`, `carnet-marquer` et `carnet-libres` de `scripts/agent-blogue/cli.mjs` lisent et mettent à jour ce fichier.

## Entrées

### 2026-10-30 · bureau · suivi des dossiers en saison des impôts
- Constat : en mars, un comptable indépendant voit quatre ou cinq clients par jour et en finalise deux ou trois. Il garde une trentaine de dossiers en suspens, presque terminés, en attente d'une réponse du client, avec des documents qui arrivent au compte-gouttes par courriel. À chaque relance, il doit se rappeler où il en était. Il a lui-même conclu que prévoir dès le départ la liste complète des documents de chaque client est impossible, car elle varie trop, mais qu'une relance automatique prend toute sa valeur quand le dossier est presque fini et qu'il sait exactement ce qui manque.
- Phrase entendue : « Le suivi de ça, c'est lourd. »
- Ce qu'on a recommandé :
- Ordre de grandeur (estimé par le client) :
- Utilisée dans : cartographier-administratif-pme

### 2026-10-30 · bureau · canal d'envoi des documents sensibles
- Constat : le portail sécurisé prévu pour recevoir les documents ne sert plus. Les clients ne s'y connectent pas, la notification est tombée dans les indésirables ou ils ne l'ont pas vue. Le comptable leur écrit, ils répondent au courriel avec les pièces jointes, numéro d'assurance sociale compris.
- Phrase entendue :
- Ce qu'on a recommandé : changer le canal par lequel ces documents arrivent avant d'automatiser les relances.
- Ordre de grandeur (estimé par le client) :
- Utilisée dans : cartographier-administratif-pme

### 2026-10-30 · tous · dispersion des demandes administratives
- Constat : un dirigeant qui gère plusieurs établissements prépare lui-même, chaque lundi, 9 à 12 factures à partir d'une liste reçue par courriel. Les reçus de dépenses de ses employés lui arrivent sur WhatsApp, une douzaine toutes les deux semaines, et il les traite un par un, le soir, au fil des arrivées.
- Phrase entendue : « Faire l'action, ça ne prend pas le temps. C'est la dispersion. »
- Ce qu'on a recommandé :
- Ordre de grandeur (estimé par le client) : une heure à une heure et demie pour les factures du lundi. Environ 25 minutes pour les reçus s'ils étaient traités d'un coup.
- Utilisée dans : cartographier-administratif-pme
