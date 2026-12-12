# Agent de blogue autonome : plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deux tâches Claude Code dans le cloud préparent un article du blogue toutes les 2 semaines, en PR, à partir du plan éditorial et d'un carnet terrain, puis intègrent les réponses de Dennis jusqu'à ce qu'il fusionne.

**Architecture:** La logique de l'agent vit dans le dépôt : une section « Mode autonome » du skill `.claude/skills/article-blogue/SKILL.md`, appuyée par de petits outils Node déterministes (`scripts/agent-blogue/`) pour lire et modifier le plan éditorial, le carnet et l'interrupteur. Les tâches cloud ne contiennent qu'une consigne de trois lignes qui renvoie au skill. Une GitHub Action vérifie chaque PR d'article.

**Tech Stack:** Node 22+ (modules ES, `node:test`, aucune dépendance ajoutée), Astro 7, GitHub Actions, `gh`, tâches planifiées Claude Code (`/schedule`), Vercel (aperçus par branche).

**Spec:** `docs/superpowers/specs/2026-11-29-agent-blogue-autonome-design.md`

## Global Constraints

- Aucune anecdote, aucun chiffre, aucun client inventé : le vécu vient du carnet ou des réponses de Dennis, sinon `[À COMPLÉTER : question précise pour Dennis]`.
- Jamais de nom, d'entreprise, de ville précise ni de détail identifiant, dans l'article comme dans le carnet (Loi 25).
- L'agent ne pousse jamais sur `main`. Une seule PR d'article ouverte à la fois, avec l'étiquette `article-blogue`.
- Tous les commentaires de l'agent dans GitHub commencent par `Agent : `.
- Branches : `article/<slug>`, ou `claude/article-<slug>` si l'environnement cloud limite les pushes aux branches `claude/*`.
- Interrupteur `docs/seo/agent.md` : `actif: oui|non`, `mode: revue|auto`, `rythme: 14 jours`, plus le compteur. Un fichier absent ou illisible vaut `actif: non`.
- Une entrée du carnet sert deux fois au plus.
- Horaires : préparation le mardi à 6 h (heure de l'Est), un mardi sur deux ; suivi chaque jour à 7 h.
- Seuil pour proposer le mode auto : 4 articles de suite sans retouche et au moins 6 entrées libres dans le carnet. Répondre aux questions ne compte pas comme une retouche.
- Textes en français, vouvoiement, sans tiret cadratin (règles de `scripts/verifier-article.mjs`).
- Aucune dépendance npm ajoutée.

## Review Focus

1. **Carnet vide ou sans entrée pour le profil du sujet** : l'agent rédige quand même, avec des `[À COMPLÉTER]` à la place du vécu, et n'invente rien. Couvert par le test `entreesDisponibles retourne [] sans entrée du profil` (tâche 2) et par la consigne de la tâche 5.
2. **Plus aucun sujet « à écrire » ou « brouillon » dans le plan** : l'agent ne rédige rien, ouvre une issue et prévient Dennis. Couvert par le test `prochainSujet retourne null quand tout est publié` (tâche 1).
3. **`docs/seo/agent.md` absent, vide ou mal écrit** : l'agent ne fait rien. Couvert par le test `lireConfig vaut inactif sur un texte vide ou invalide` (tâche 3).
4. **Dennis a modifié l'article dans GitHub et a aussi commenté** : la tâche de suivi part de sa version (`git pull`) et n'écrase rien. Couvert par la consigne de la tâche 5 et par le scénario 3 de la tâche 7.
5. **Entrée du carnet déjà utilisée deux fois** : elle n'est plus proposée. Couvert par le test `entreesDisponibles exclut une entrée utilisée deux fois` (tâche 2).

---

## Structure des fichiers

| Fichier | Rôle |
|---|---|
| `scripts/agent-blogue/plan.mjs` | Lire le prochain sujet du plan éditorial, changer l'état d'un sujet |
| `scripts/agent-blogue/carnet.mjs` | Lire le carnet, filtrer les entrées libres, marquer une entrée utilisée |
| `scripts/agent-blogue/config.mjs` | Lire l'interrupteur, écrire le compteur |
| `scripts/agent-blogue/questions.mjs` | Lister les `[À COMPLÉTER]` / `[À ÉCRIRE]` qui restent dans un article |
| `scripts/agent-blogue/cli.mjs` | Point d'entrée en ligne de commande, sortie JSON, pour le skill |
| `scripts/agent-blogue/*.test.mjs` | Tests `node:test` |
| `docs/seo/carnet-terrain.md` | Le carnet (format de la conception, section 5.2) |
| `docs/seo/agent.md` | L'interrupteur et le compteur |
| `.github/workflows/verifier-article.yml` | Vérification des PR d'articles |
| `.claude/skills/humanizer-fr/` | Copie du skill du Mac |
| `.claude/skills/article-blogue/SKILL.md` | Nouvelle section « Mode autonome » |
| `.claude/agents/redacteur-blogue.md` | Accepte les entrées du carnet comme notes de terrain |

---

### Task 1: Plan éditorial et outil en ligne de commande

**Files:**
- Create: `scripts/agent-blogue/plan.mjs`, `scripts/agent-blogue/cli.mjs`
- Test: `scripts/agent-blogue/plan.test.mjs`
- Modify: `package.json` (script `test`), `docs/seo/plan-editorial.md` (documenter l'état « en revue »)

**Interfaces:**
- Produces:
  - `prochainSujet(plan: string) -> { numero: number, sujet: string, profil: 'sites'|'bureau'|'tous', pilier: string } | null` : la première ligne du tableau de la section « ## 3. » dont l'état commence par `à écrire` ou `brouillon`.
  - `mettreEtat(plan: string, numero: number, etat: string) -> string` : remplace la cellule État de la ligne `numero` de la section 3. Si le texte du sujet (sans ` ?` final) est aussi l'article d'une ligne du tableau « ## 2. Piliers », sa cellule État change aussi. Lève une `Error` si le numéro est introuvable.
  - CLI : `node scripts/agent-blogue/cli.mjs prochain-sujet` affiche le JSON (ou `null`) ; `node scripts/agent-blogue/cli.mjs etat-sujet <numero> "<etat>"` réécrit `docs/seo/plan-editorial.md`. Chemins relatifs à la racine du dépôt (`process.cwd()`). Commande inconnue : message d'usage, code 2.

- [ ] **Step 1: Écrire les tests qui échouent** dans `plan.test.mjs`, sur un plan miniature en texte (sections 2 et 3, mêmes colonnes que le vrai fichier) :
  - `prochainSujet saute les sujets publiés` : avec #1 « publié 2026-10-30 (...) » et #2 « à écrire », retourne `{ numero: 2, sujet: 'Comment relancer les documents des clients sans y passer ses soirées ?', profil: 'bureau', pilier: 'B' }`.
  - `prochainSujet prend aussi un brouillon` : #2 à l'état « brouillon » est retourné.
  - `prochainSujet retourne null quand tout est publié`.
  - `prochainSujet ignore un sujet en revue` : #2 « en revue (PR #12) », #3 « à écrire » : retourne le #3.
  - `mettreEtat change la ligne du sujet` : `mettreEtat(plan, 2, 'en revue (PR #12)')` contient `| en revue (PR #12) |` sur la ligne #2, et les autres lignes sont identiques.
  - `mettreEtat met aussi à jour le pilier` : sujet #4 « Organiser son cabinet avant d'embaucher ses premiers employés » : la ligne B du tableau des piliers prend le même état.
  - `mettreEtat lève une erreur pour un numéro absent` : `assert.throws(() => mettreEtat(plan, 99, 'x'))`.
  - Un test sur le vrai fichier : `prochainSujet(readFileSync('docs/seo/plan-editorial.md'))` retourne le numéro 2.

- [ ] **Step 2: Lancer les tests** : `node --test scripts/agent-blogue/` puis vérifier l'échec (module introuvable).

- [ ] **Step 3: Écrire `plan.mjs` et `cli.mjs`** avec les signatures ci-dessus. Découpage du tableau Markdown par `|`, en gardant intacts les espaces des lignes non modifiées.

- [ ] **Step 4: Ajouter le script de test** dans `package.json` : `"test": "node --test \"scripts/**/*.test.mjs\""`. Lancer `npm test` et vérifier que tout passe (PASS).

- [ ] **Step 5: Ajouter l'état « en revue »** dans `docs/seo/plan-editorial.md`, sous le tableau de la section 3 : `États : « à écrire », « brouillon », « en revue (PR #n) » pendant que l'agent attend la fusion, « publié AAAA-MM-JJ (/blog/<slug>) ».`

- [ ] **Step 6: Commit**

```bash
git add scripts/agent-blogue package.json docs/seo/plan-editorial.md
git commit -m "Agent blogue : lecture et mise à jour du plan éditorial"
```

---

### Task 2: Carnet terrain

**Files:**
- Create: `scripts/agent-blogue/carnet.mjs`, `docs/seo/carnet-terrain.md`
- Test: `scripts/agent-blogue/carnet.test.mjs`
- Modify: `scripts/agent-blogue/cli.mjs`

**Interfaces:**
- Consumes: `cli.mjs` (tâche 1).
- Produces:
  - Format d'une entrée : un titre `### AAAA-MM-JJ · <profil> · <thème>`, puis des lignes `- Constat :`, `- Phrase entendue :`, `- Ce qu'on a recommandé :`, `- Ordre de grandeur (estimé par le client) :`, `- Utilisée dans :` (les champs vides sont permis, sauf Constat).
  - `lireCarnet(texte: string) -> Array<{ titre: string, date: string, profil: string, theme: string, texte: string, utiliseeDans: string[] }>` : `titre` est la ligne `###` sans les dièses, `texte` est le bloc complet de l'entrée, `utiliseeDans` est la liste des slugs séparés par des virgules (vide si `(vide)` ou rien).
  - `entreesDisponibles(entrees, profil: string) -> entrees` : entrées dont le profil vaut `profil` ou `tous` (et toutes les entrées si `profil` vaut `tous`), utilisées moins de 2 fois.
  - `marquerUtilisee(texte: string, titre: string, slug: string) -> string` : ajoute `slug` à la ligne `Utilisée dans` de l'entrée `titre` (sans doublon) ; lève une `Error` si le titre est introuvable.
  - CLI : `carnet-dispo <profil>` (JSON du tableau), `carnet-marquer "<titre>" <slug>` (réécrit `docs/seo/carnet-terrain.md`), `carnet-libres` (affiche le nombre d'entrées jamais utilisées, pour le seuil du mode auto).

- [ ] **Step 1: Écrire les tests qui échouent** :
  - `lireCarnet lit une entrée complète` : date, profil `bureau`, thème `relance des documents clients`, `utiliseeDans` vaut `[]` pour `(vide)`.
  - `lireCarnet lit plusieurs slugs` : `Utilisée dans : a-b, c-d` donne `['a-b', 'c-d']`.
  - `entreesDisponibles garde le profil demandé et les entrées tous`.
  - `entreesDisponibles retourne [] sans entrée du profil`.
  - `entreesDisponibles exclut une entrée utilisée deux fois`.
  - `marquerUtilisee remplace (vide) puis ajoute à la suite` : deux appels donnent `- Utilisée dans : s1, s2`.
  - `marquerUtilisee ne duplique pas un slug`.
  - `le vrai carnet se lit` : `lireCarnet(readFileSync('docs/seo/carnet-terrain.md'))` a au moins 2 entrées, chacune avec un Constat non vide.

- [ ] **Step 2: Lancer `npm test`** et vérifier l'échec.

- [ ] **Step 3: Écrire `carnet.mjs`** et ajouter les trois commandes au CLI.

- [ ] **Step 4: Créer `docs/seo/carnet-terrain.md`** : un court mode d'emploi en tête (à quoi sert le carnet, règles d'anonymat de la conception 5.2, format d'une entrée, le fait que le dépôt est privé), puis 2 ou 3 entrées tirées **uniquement** de l'article publié `src/content/blog/cartographier-administratif-pme.md` (le comptable en saison des impôts, la phrase « Le suivi de ça, c'est lourd. »), avec `Utilisée dans : cartographier-administratif-pme`. N'ajouter aucun fait qui n'est pas déjà dans l'article.

- [ ] **Step 5: Lancer `npm test`** et vérifier que tout passe (PASS).

- [ ] **Step 6: Commit**

```bash
git add scripts/agent-blogue docs/seo/carnet-terrain.md
git commit -m "Agent blogue : carnet terrain"
```

---

### Task 3: Interrupteur et questions restantes

**Files:**
- Create: `scripts/agent-blogue/config.mjs`, `scripts/agent-blogue/questions.mjs`, `docs/seo/agent.md`
- Test: `scripts/agent-blogue/config.test.mjs`, `scripts/agent-blogue/questions.test.mjs`
- Modify: `scripts/agent-blogue/cli.mjs`

**Interfaces:**
- Consumes: `cli.mjs`.
- Produces:
  - `lireConfig(texte: string) -> { actif: boolean, mode: 'revue'|'auto', rythme: number, compteur: number }` : lit les lignes `cle: valeur`, ignore ce qui suit `#`. `actif` vaut vrai seulement pour `oui`. Mode inconnu : `revue`. `rythme` : nombre de jours (14 par défaut). `compteur` : 0 par défaut.
  - `ecrireCompteur(texte: string, n: number) -> string` : remplace ou ajoute la ligne `compteur: n`.
  - `questionsRestantes(markdown: string) -> string[]` : le contenu de chaque `[À COMPLÉTER : …]` et `[À ÉCRIRE : …]` (ou sans deux-points), hors commentaires HTML, dans l'ordre. Même motif que `scripts/verifier-article.mjs`.
  - CLI : `config` (JSON ; fichier absent = `{ actif: false, ... }`), `compteur <n>` (réécrit `docs/seo/agent.md`), `questions <fichier>` (JSON).

- [ ] **Step 1: Écrire les tests qui échouent** :
  - `lireConfig lit le fichier type` : `actif: oui`, `mode: revue   # revue | auto`, `rythme: 14 jours` donnent `{ actif: true, mode: 'revue', rythme: 14, compteur: 0 }`.
  - `lireConfig vaut inactif sur un texte vide ou invalide` : `''` et `'n importe quoi'` donnent `actif: false`.
  - `lireConfig ramène un mode inconnu à revue`.
  - `ecrireCompteur ajoute puis remplace la ligne`.
  - `questionsRestantes trouve les deux marqueurs` : un texte avec `[À COMPLÉTER : Quelle phrase avez-vous entendue ?]` et `[À ÉCRIRE]` retourne 2 éléments, le premier valant `Quelle phrase avez-vous entendue ?`.
  - `questionsRestantes ignore les commentaires HTML`.
  - `questionsRestantes retourne [] pour l'article publié`.

- [ ] **Step 2: Lancer `npm test`** et vérifier l'échec.

- [ ] **Step 3: Écrire `config.mjs`, `questions.mjs`** et les commandes du CLI.

- [ ] **Step 4: Créer `docs/seo/agent.md`** : en tête, une phrase disant que Dennis seul change `actif` et `mode`, et que l'agent ne touche qu'à `compteur`. Puis `actif: oui`, `mode: revue          # revue | auto`, `rythme: 14 jours`, `compteur: 0  # articles fusionnés à la suite sans retouche de Dennis`. Ensuite, les conditions du mode auto et le seuil (conception 5.6), recopiés en clair.

- [ ] **Step 5: Lancer `npm test`** (PASS), puis `node scripts/agent-blogue/cli.mjs config` : la sortie doit être `{"actif":true,"mode":"revue","rythme":14,"compteur":0}`.

- [ ] **Step 6: Commit**

```bash
git add scripts/agent-blogue docs/seo/agent.md
git commit -m "Agent blogue : interrupteur et questions restantes"
```

---

### Task 4: Vérification GitHub et humanizer-fr

**Files:**
- Create: `.github/workflows/verifier-article.yml`, `.claude/skills/humanizer-fr/` (copie de `~/.claude/skills/humanizer-fr/`)

**Interfaces:**
- Consumes: `npm test` (tâches 1 à 3), `scripts/verifier-article.mjs`.
- Produces: une vérification nommée `verifier-article` sur chaque PR, que la tâche 5 attend en mode auto (`gh pr checks <n> --watch`).

- [ ] **Step 1: Écrire le workflow.** Déclencheur `pull_request` sur `src/content/blog/**`, `scripts/**`, `docs/seo/**`. Un job `verifier-article` sur `ubuntu-latest` : checkout avec `fetch-depth: 0`, Node 22 avec cache npm, `npm ci`, `npm test`, puis `node scripts/verifier-article.mjs` sur chaque `src/content/blog/*.md` modifié par rapport à la base de la PR (`git diff --name-only origin/${{ github.base_ref }}...HEAD`), puis `npm run build`. Le job échoue si l'une des étapes échoue.

- [ ] **Step 2: Vérifier les commandes du job en local**, dans l'ordre : `npm ci && npm test && node scripts/verifier-article.mjs src/content/blog/cartographier-administratif-pme.md && npm run build`. Résultat attendu : tous les tests passent, « Aucun problème bloquant. » et le build réussit. Puis vérifier que le fichier YAML se lit : `node -e "require('node:fs').readFileSync('.github/workflows/verifier-article.yml','utf8')"` et relecture de l'indentation.

- [ ] **Step 3: Copier humanizer-fr** : `cp -R ~/.claude/skills/humanizer-fr .claude/skills/`. Vérifier que `.claude/skills/humanizer-fr/SKILL.md` existe et que son en-tête `name:` vaut `humanizer-fr`.

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/verifier-article.yml .claude/skills/humanizer-fr
git commit -m "Agent blogue : vérification des PR et skill humanizer-fr dans le dépôt"
```

---

### Task 5: Mode autonome dans le skill et le rédacteur

**Files:**
- Modify: `.claude/skills/article-blogue/SKILL.md` (nouvelle section après « Mettre à jour un article publié », règle de publication en tête), `.claude/agents/redacteur-blogue.md` (section « Ce que vous recevez »)

**Interfaces:**
- Consumes: les commandes du CLI (tâches 1 à 3), la vérification `verifier-article` (tâche 4).
- Produces: deux points d'entrée que les tâches cloud citent mot pour mot : « mode autonome, étape préparation » et « mode autonome, étape suivi ».

- [ ] **Step 1: Changer la règle de publication** en tête du skill : « En conversation, rien n'est publié sans un "publie" explicite de Dennis. En mode autonome, la fusion de la PR par Dennis vaut "publie" ; l'agent ne fusionne lui-même qu'en mode auto, aux conditions de `docs/seo/agent.md`. »

- [ ] **Step 2: Écrire la sous-section « Mode autonome : préparation »**, qui reprend la conception 5.3, avec les commandes exactes :
  1. `node scripts/agent-blogue/cli.mjs config` : si `actif` est faux, s'arrêter sans rien faire.
  2. `gh pr list --label article-blogue --state open` : s'il y en a une, commenter `Agent : rappel, cet article attend encore vos réponses ou votre fusion.`, envoyer le courriel de rappel et s'arrêter.
  3. Rattraper les PR `article-blogue` fusionnées depuis la dernière préparation (`gh pr list --label article-blogue --state merged`) : `etat-sujet <n> "publié AAAA-MM-JJ (/blog/<slug>)"` avec la date de fusion ; mettre à jour le compteur (règle de la conception 5.6 : comparer la version fusionnée avec le dernier commit de l'agent, et chercher un commentaire de Dennis qui demande un changement).
  4. `prochain-sujet` : si `null`, ouvrir une issue « Agent blogue : plus de sujet à écrire », prévenir Dennis, s'arrêter.
  5. `carnet-dispo <profil>` ; donner au rédacteur les entrées retenues, mot pour mot, à la place de l'entrevue ; `carnet-marquer` pour chacune.
  6. Rédaction et vérifications comme aux sections 3 et 4 du skill (mêmes contrôles de `dist/`), sauf que les `[À COMPLÉTER]` restent dans le texte.
  7. Dans la même branche : `draft: false`, `date` du jour, ligne `llms.txt`, `etat-sujet <n> "en revue (PR #<n>)"` (après création de la PR, dans un second commit).
  8. `gh pr create --label article-blogue` avec la description dans l'ordre de la conception 5.3, étape 9 ; les questions viennent de `questions <fichier>`, numérotées.
  9. Si le compteur atteint 4 et que `carnet-libres` vaut au moins 6, ajouter dans la PR : `Agent : les conditions pour passer en mode auto sont réunies. Vous pouvez changer « mode » dans docs/seo/agent.md.`
  10. Mode auto : appliquer l'étape « Fusion en mode auto » ci-dessous.

- [ ] **Step 3: Écrire la sous-section « Mode autonome : suivi »**, qui reprend la conception 5.4 :
  1. `config` (s'arrêter si inactif) ; trouver la PR ouverte `article-blogue` ; s'il n'y en a pas, s'arrêter.
  2. `git pull` de la branche avant toute modification. Ne jamais écraser un commit de Dennis.
  3. Lire les commentaires plus récents que le dernier commentaire `Agent :` qui ne commencent pas par `Agent :`. S'il n'y en a pas, s'arrêter.
  4. Intégrer chaque réponse à son `[À COMPLÉTER]`, appliquer les changements demandés, ajouter au carnet les nouvelles observations anonymisées (`Utilisée dans` = le slug).
  5. Revérifier (vérificateur, `humanizer-fr`, build), pousser, répondre `Agent : ` avec ce qui a changé et ce qui reste ouvert.
  6. Si `questions` est vide : `date` du jour, commentaire `Agent : prêt à publier.`, courriel à Dennis. En mode auto : « Fusion en mode auto ».

- [ ] **Step 4: Écrire « Fusion en mode auto »** : fusionner (`gh pr merge <n> --squash`) seulement si `questions` est vide, qu'au moins une entrée du carnet est citée dans la PR, que chaque règle (Loi 25, Revenu Québec, ARC, CNESST) cite une source officielle, et que `gh pr checks <n> --watch` se termine en succès. Sinon, `Agent : je laisse cet article en revue, parce que …`.

- [ ] **Step 5: Écrire « Prévenir Dennis et échecs »** : courriel court par le connecteur Gmail à l'adresse de Dennis (connue de la tâche cloud, jamais écrite dans le dépôt). Sujets : `Blogue : article prêt à relire`, `Blogue : prêt à publier`, `Blogue : échec de l'agent`. Si le connecteur n'est pas disponible, le dire dans la PR ou l'issue et continuer. En cas d'échec : issue `Agent blogue : échec du AAAA-MM-JJ` avec l'erreur. Préfixe de branche : `article/`, ou `claude/article-` si le push est refusé.

- [ ] **Step 6: Adapter `redacteur-blogue.md`**, section « Ce que vous recevez » : les notes de terrain peuvent venir de l'entrevue ou d'entrées du carnet terrain (`docs/seo/carnet-terrain.md`), citées mot pour mot. Les deux comptent comme vécu, rien d'autre ne compte.

- [ ] **Step 7: Relire à blanc.** Lancer un sous-agent neuf, qui reçoit seulement le skill et le rédacteur modifiés. Lui demander de dérouler sur papier l'étape préparation avec le vrai plan éditorial et le vrai carnet (sujet #2, profil `bureau`), et de lister chaque endroit où il devrait deviner. Corriger le skill jusqu'à ce qu'il ne reste aucune ambiguïté bloquante. Lancer `node scripts/verifier-article.mjs` n'est pas nécessaire ici : ce ne sont pas des articles.

- [ ] **Step 8: Commit**

```bash
git add .claude/skills/article-blogue/SKILL.md .claude/agents/redacteur-blogue.md
git commit -m "Agent blogue : mode autonome du skill article-blogue"
```

---

### Task 6: Mise en service (avec Dennis)

Cette tâche touche des comptes : chaque action marquée **Dennis** est faite par lui, et l'agent ne fait rien à sa place.

**Files:** aucun dans le dépôt.

**Interfaces:**
- Consumes: tout ce qui précède, fusionné dans `main`.
- Produces: deux tâches cloud `blogue-preparation` et `blogue-suivi`, et une étiquette GitHub `article-blogue`.

- [ ] **Step 1: Ouvrir la PR de cette branche** (`docs/agent-blogue-autonome` vers `main`). Vérifier que `verifier-article` s'exécute, puis attendre que **Dennis** fusionne. Le skill doit être sur `main` pour que les tâches cloud le voient.

- [ ] **Step 2: Dennis passe le dépôt en privé** (GitHub, Settings, Change visibility). Ensuite, pousser une branche de test vide et vérifier qu'un aperçu Vercel est créé pour elle, avec l'outil Vercel `list_deployments` (projet `optimize-ai-solutions`). Supprimer la branche de test.

- [ ] **Step 3: Créer l'étiquette** : `gh label create article-blogue --description "Article préparé par l'agent de blogue"`.

- [ ] **Step 4: Créer les deux tâches cloud** avec le skill `/schedule`, sur le dépôt `dennismarfo/optimize-ai-solutions`, avec le connecteur Gmail activé si l'interface le permet :
  - `blogue-preparation`, le mardi à 6 h (America/Toronto), un mardi sur deux. Consigne : `Suivez .claude/skills/article-blogue/SKILL.md, mode autonome, étape préparation. Les courriels vont à l'adresse de Dennis : <adresse fournie par Dennis au moment de la création>.`
  - `blogue-suivi`, chaque jour à 7 h. Même consigne, avec « étape suivi ».
  Si le planificateur ne connaît pas « un mardi sur deux », le planifier chaque mardi et ajouter à la consigne : `Ne faites rien si la dernière PR article-blogue a été créée il y a moins de 13 jours.`

- [ ] **Step 5: Noter dans `docs/seo/plan-editorial.md`, section 4**, une case cochée « Agent de blogue en service le AAAA-MM-JJ (tâches blogue-preparation et blogue-suivi) ». Ce changement passe par la première PR de l'agent, pas par `main`.

---

### Task 7: Essai réel de bout en bout

- [ ] **Step 1: Lancer `blogue-preparation` à la main** (exécution immédiate de la tâche planifiée). Résultat attendu :
  - une PR `article-blogue` sur le sujet #2 ;
  - la vérification `verifier-article` est rouge s'il reste des questions, verte sinon ;
  - l'aperçu Vercel est publié dans la PR ;
  - le sujet #2 est « en revue (PR #n) » dans la branche ;
  - Dennis a reçu le courriel.
  
  Relire l'article : aucun fait de vécu qui ne vient pas du carnet.

- [ ] **Step 2: Scénario réponses.** Dennis répond aux questions dans un commentaire de la PR. Lancer `blogue-suivi` à la main. Résultat attendu :
  - les `[À COMPLÉTER]` sont remplis ;
  - une nouvelle entrée apparaît dans le carnet ;
  - l'agent répond par `Agent : …` ;
  - quand il ne reste plus de question, la vérification passe au vert, l'agent écrit `Agent : prêt à publier.` et le courriel part.

- [ ] **Step 3: Scénario modification directe.** Dennis change une phrase dans GitHub, puis commente une demande. Relancer `blogue-suivi` : sa phrase est toujours là et la demande est appliquée.

- [ ] **Step 4: Scénario PR déjà ouverte.** Relancer `blogue-preparation` avant la fusion. Résultat attendu : aucune nouvelle PR, seulement un commentaire de rappel.

- [ ] **Step 5: Publication.** Dennis fusionne. Vérifier que `https://www.optiai-solutions.com/blog/<slug>` répond 200, que `/llms.txt` contient la ligne de l'article, et que le sitemap le liste. Le passage à « publié » dans le plan éditorial sera fait par la préparation suivante (tâche 5, étape 2, point 3).
