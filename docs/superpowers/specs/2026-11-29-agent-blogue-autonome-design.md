# Agent de blogue autonome : conception

Date : 2026-11-29. Statut : relu, en attente d’approbation de Dennis.

## 1. Intention

Publier régulièrement sur `https://www.optiai-solutions.com/blog` des articles qui font remonter OptiAI dans Google et le font citer par les assistants IA (ChatGPT, Perplexity, Gemini, Claude), sans que Dennis ait à lancer la rédaction lui-même.

Le **pourquoi** : la constance (un article toutes les 2 semaines, tenu dans la durée) est l'un des six leviers du plan éditorial, et c'est celui qui casse en premier quand le travail se fait à la main. L'agent tient le rythme, et Dennis garde le contrôle sur ce qui part en ligne.

Deux phases :
1. **Mode revue** (au départ) : l'agent prépare tout et ouvre une demande de fusion (PR). Dennis répond aux questions terrain, relit l'aperçu Vercel et fusionne. Fusionner, c'est publier.
2. **Mode auto** (plus tard, activé par Dennis) : quand les articles passent sans correction, l'agent active la fusion automatique sur ses PR qui remplissent toutes les conditions.

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs**
- Un article prêt à relire toutes les 2 semaines, sans intervention pour le lancer.
- Le même niveau d'exigence que le skill `/article-blogue` actuel : « En bref », H2 en questions avec réponse de 40 à 80 mots, FAQ de 3 à 5 questions, sources officielles, liens internes, JSON-LD `BlogPosting` et `FAQPage`, `llms.txt` et plan éditorial à jour.
- Moins de 10 minutes de travail pour Dennis par article en mode revue.
- Un `carnet-terrain.md` qui se remplit au fil des réponses de Dennis et qui rend possible le mode auto sans articles génériques.

**Non-objectifs (pour cette version)**
- Publier sur LinkedIn : l'agent rédige le post, mais Dennis le publie.
- Choisir les sujets à partir des données de Search Console : l'agent suit le tableau du plan éditorial.
- Générer des images.
- Mettre à jour les anciens articles automatiquement.

**Anti-objectifs (échec même si « ça marche »)**
- Une anecdote, un chiffre ou un client inventé. Tout le vécu vient du carnet ou des réponses de Dennis, sinon la section reste générale.
- Une erreur réglementaire publiée (Loi 25, Revenu Québec, ARC, CNESST) : chaque règle renvoie à sa source officielle, sinon `[À COMPLÉTER]`.
- Un texte qui sonne IA ou qui enfreint les règles de la marque (vérifiées par `scripts/verifier-article.mjs`).
- Quoi que ce soit poussé directement sur `main` en mode revue.
- Plus d'un article toutes les 2 semaines, ou deux articles qui visent la même requête.
- Un nom de client ou une information qui permet d'identifier quelqu'un, dans l'article ou dans le carnet (Loi 25).

## 3. Contraintes et existant

- Site : Astro 7, sur Vercel (projet `optimize-ai-solutions`, équipe `dennismarfos-projects`). La production est `main`. Chaque branche poussée reçoit un aperçu Vercel, et l'intégration GitHub de Vercel publie le lien dans la PR.
- Dépôt : `github.com/dennismarfo/optimize-ai-solutions`, **public aujourd'hui, à passer en privé** (décision de Dennis) avant d'y mettre le carnet, pour que les notes brutes, les réponses de Dennis et les brouillons ne soient pas lisibles par tous. C'est Dennis qui fait le changement dans GitHub. Vérifier ensuite que les déploiements Vercel suivent toujours. Compte GitHub gratuit : une vérification ne peut pas être rendue obligatoire sur un dépôt privé (voir 5.5).
- Le skill `humanizer-fr`, qu'utilise `redacteur-blogue`, n'existe que dans `~/.claude/skills` sur le Mac. Il est copié dans `.claude/skills/humanizer-fr/` pour que l'agent cloud y ait accès.
- Articles : `src/content/blog/<slug>.md`, avec le schéma de `src/content.config.ts` (title, description, date, draft, maj, profil, resume, faq).
- Déjà en place à réutiliser tel quel : `.claude/skills/article-blogue/SKILL.md`, `.claude/agents/redacteur-blogue.md`, `scripts/verifier-article.mjs`, `docs/seo/plan-editorial.md`, `public/llms.txt`.
- La vérification bloque déjà sur `[À COMPLÉTER ...]` et `[À ÉCRIRE ...]`. On s'en sert comme verrou : une PR qui contient encore une question ne peut pas passer.
- L'agent tourne dans le cloud (tâche planifiée Claude Code) : pas de Mac allumé requis, et aucune conversation en direct avec Dennis.

## 4. Approches envisagées

| | Approche | Ce qu'elle apporte | Ce qu'elle coûte |
|---|---|---|---|
| **1 (retenue)** | **Tâche planifiée Claude Code dans le cloud** | Presque rien à coder, réutilise le skill et le sous-agent existants, tourne Mac éteint | Dépend de l'abonnement Claude, journaux moins détaillés que GitHub |
| 2 | GitHub Action avec l'API Claude | Tout visible dans GitHub, très standard pour la fusion auto | Clé API payée à l'usage, plus de configuration |
| 3 | Tâche planifiée sur le Mac | La plus simple | Ne tourne que si le Mac est allumé |

Dennis a choisi l'approche 1, avec le carnet terrain. Une petite GitHub Action s'ajoute quand même pour la vérification (section 5.5) : elle ne rédige rien, elle sert de garde-fou et rend la fusion automatique possible plus tard.

## 5. Conception

### 5.1 Vue d'ensemble

```
Mardi, une semaine sur deux ─► Tâche « préparation »
   prochain sujet du plan ─► carnet terrain ─► rédaction (redacteur-blogue)
   ─► vérification + build ─► branche article/<slug> ─► PR (étiquette article-blogue)
                                                        │
                              Vercel publie l'aperçu ◄──┘
                                                        │
Chaque jour ─► Tâche « suivi » ◄── commentaire de Dennis dans la PR
   intègre les réponses ─► met à jour le carnet ─► revérifie ─► pousse
                                                        │
                                  Dennis fusionne ─► en ligne (Vercel, main)
```

### 5.2 Le carnet terrain

Fichier `docs/seo/carnet-terrain.md`, en Markdown, tenu à la main par Dennis et complété par l'agent.

Une entrée par observation :

```markdown
### 2026-11-29 · bureau · relance des documents clients
- Constat : une comptable relance chaque client 3 ou 4 fois par courriel en mars, à la main.
- Phrase entendue : « Je passe mes soirées à courir après des T4. »
- Ce qu'on a recommandé : une seule liste de pièces par client, envoyée une fois, avec un rappel automatique.
- Ordre de grandeur (estimé par le client) : environ 5 h par semaine en saison.
- Utilisée dans : (vide)
```

Règles :
- Jamais de nom, d'entreprise, de ville précise ni de détail qui identifie quelqu'un.
- Le profil (`sites`, `bureau`, `tous`) et un thème court servent à l'agent pour trouver les bonnes entrées.
- `Utilisée dans` reçoit le slug de l'article. Une entrée peut servir deux fois au plus, jamais deux fois sous le même angle.
- Quand Dennis répond dans une PR, la tâche de suivi ajoute ses réponses au carnet sous forme d'entrées, puis lui laisse corriger le texte dans la même PR.

### 5.3 Tâche « préparation » (toutes les 2 semaines)

Planifiée le mardi à 6 h (heure de l'Est), une semaine sur deux. Elle suit le skill `/article-blogue` en **mode autonome** : une nouvelle section du skill, qui remplace l'entrevue en direct.

1. Lire `docs/seo/agent.md` (section 5.6). Si `actif: non`, s'arrêter.
2. S'il existe déjà une PR ouverte avec l'étiquette `article-blogue`, ne rien rédiger : ajouter un commentaire de rappel à cette PR et s'arrêter. Une seule PR à la fois.
3. Prendre le premier sujet « à écrire » du plan éditorial.
4. Chercher dans le carnet les entrées du même profil et du même thème, non encore utilisées.
5. Lancer `redacteur-blogue` avec le sujet, le profil, le pilier, les entrées du carnet citées mot pour mot à la place des réponses à l'entrevue, et la liste des articles publiés pour les liens internes.
6. Là où il manque du vécu ou une source sûre, l'agent écrit `[À COMPLÉTER : question précise pour Dennis]` au lieu d'inventer.
7. Lancer `verifier-article.mjs` et `npm run build`, puis vérifier le JSON-LD, l'« En bref » et la FAQ dans `dist/`, comme le skill le fait déjà. Seuls les `[À COMPLÉTER]` peuvent rester bloquants à ce stade.
8. Dans la même branche `article/<slug>` :
   - l'article avec `draft: false` et `date` = le jour de la préparation ;
   - la ligne de l'article dans `public/llms.txt` ;
   - le sujet passé à « en revue (PR #n) » dans le plan éditorial ;
   - le rattrapage des articles fusionnés depuis la PR précédente : leur sujet passe à « publié AAAA-MM-JJ (/blog/<slug>) », avec la date de fusion lue dans GitHub.
9. Pousser et ouvrir la PR avec l'étiquette `article-blogue`. Description de la PR, dans cet ordre :
   - **Questions pour Dennis**, numérotées (vide s'il n'en reste aucune) ;
   - titre et description tels que Google les affichera, nombre de mots, sources citées ;
   - entrées du carnet utilisées ;
   - le post LinkedIn prêt à copier (règles du skill, section 5) ;
   - le rappel Search Console après la mise en ligne.

L'aperçu Vercel arrive tout seul dans la PR.

**Prévenir Dennis.** L'agent agit probablement avec le compte GitHub de Dennis, et GitHub n'avertit personne de ses propres actions. L'agent envoie donc lui-même un courriel court à Dennis (connecteur Gmail dans la tâche cloud) : à l'ouverture de la PR, quand l'article est « Prêt à publier », et en cas d'échec. Le constructeur vérifie que le connecteur est accessible depuis une tâche cloud. Sinon, il propose une autre voie à Dennis avant de continuer. Tous les commentaires de l'agent dans GitHub commencent par « Agent : », pour qu'on ne les confonde jamais avec ceux de Dennis.

### 5.4 Tâche « suivi » (chaque jour)

Planifiée chaque jour à 7 h. Elle ne fait rien s'il n'y a ni PR ouverte `article-blogue` ni nouveau commentaire de Dennis depuis le dernier passage de l'agent.

1. Lire les nouveaux commentaires de Dennis dans la PR, c'est-à-dire ceux qui ne commencent pas par « Agent : ».
2. Intégrer chaque réponse à l'endroit du `[À COMPLÉTER]` correspondant. Si Dennis demande un changement, l'appliquer.
3. Ajouter au carnet les nouvelles observations tirées de ses réponses, anonymisées, avec `Utilisée dans: <slug>`.
4. Relancer la vérification et le build, pousser, et répondre dans la PR avec ce qui a changé et ce qui reste ouvert.
5. Quand il ne reste plus de question, mettre à jour la `date` de l'article au jour même, l'écrire dans la PR (« Agent : prêt à publier ») et prévenir Dennis par courriel. Quelques jours d'écart entre cette date et la fusion, c'est acceptable.
6. En mode auto, si toutes les conditions de 5.6 sont maintenant réunies, procéder à la fusion comme en 5.6.

Si Dennis a déjà modifié le fichier lui-même dans GitHub, l'agent part de sa version et n'écrase rien.

**L'agent ne pousse jamais rien sur `main`.** Le passage à « publié » dans le plan éditorial se fait dans la PR suivante (5.3, étape 8).

### 5.5 Garde-fou GitHub

Une GitHub Action `verifier-article.yml` sur chaque PR qui touche `src/content/blog/**` :
- lance `node scripts/verifier-article.mjs` sur chaque article modifié ;
- lance `npm run build`.

Sur un dépôt privé avec un compte GitHub gratuit, elle ne peut pas être rendue obligatoire. Elle affiche donc un statut rouge ou vert dans la PR, que Dennis voit avant de fusionner. En mode auto, l'agent attend lui-même qu'elle soit verte avant de fusionner (5.6). Si Dennis passe un jour à GitHub Pro, on la rend obligatoire sur `main`, et la fusion automatique native de GitHub (`gh pr merge --auto`) devient possible.

### 5.6 L'interrupteur

Fichier `docs/seo/agent.md`, modifié par Dennis seulement :

```markdown
actif: oui
mode: revue          # revue | auto
rythme: 14 jours
```

En **mode auto**, la tâche de préparation ou la tâche de suivi fusionne la PR (squash) seulement si toutes ces conditions sont réunies :
- aucune question pour Dennis ;
- au moins une entrée du carnet utilisée (l'article contient du vécu) ;
- aucune affirmation réglementaire sans lien vers une source officielle ;
- la vérification GitHub est terminée et verte (l'agent attend le résultat ; s'il n'est pas prêt, le passage suivant réessaie).

Sinon, la PR reste en mode revue pour cet article, et l'agent le dit dans la PR.

**Quand passer en auto** (décision de Dennis, que l'agent ne prend jamais seul) : l'agent tient un compteur dans `docs/seo/agent.md`, le nombre d'articles fusionnés à la suite sans retouche de Dennis. Répondre aux questions de l'agent ne compte pas comme une retouche. Comptent comme retouche : un commit de Dennis qui modifie le texte (vu en comparant la version fusionnée avec le dernier push de l'agent), ou un commentaire qui demande un changement. Quand il atteint 4 et que le carnet a au moins 6 entrées non utilisées, il le signale dans la PR suivante.

### 5.7 Modifications aux fichiers existants

- `.claude/skills/article-blogue/SKILL.md` : nouvelle section « Mode autonome » qui reprend 5.3 et 5.4. Le mode conversation actuel ne change pas.
- La règle « rien n'est publié sans un "publie" explicite » devient : « en conversation, rien n'est publié sans "publie" ; en mode autonome, fusionner la PR vaut "publie" ».
- `docs/seo/plan-editorial.md` : nouvel état « en revue (PR #n) ».
- Nouveaux fichiers : `docs/seo/carnet-terrain.md` (avec 2 ou 3 entrées tirées de l'article déjà publié, pour l'exemple), `docs/seo/agent.md`, `.github/workflows/verifier-article.yml`, `.claude/skills/humanizer-fr/` (copie du skill du Mac).

### 5.8 Mise en place des tâches cloud

Deux tâches planifiées Claude Code (skill `/schedule`), chacune avec accès au dépôt GitHub :
- `blogue-preparation` : tous les 14 jours, le mardi à 6 h ;
- `blogue-suivi` : tous les jours à 7 h.

Leur consigne tient en quelques lignes et renvoie au skill (« Suivez `.claude/skills/article-blogue/SKILL.md`, mode autonome, étape préparation »). La logique vit dans le dépôt, versionnée, pas dans la configuration des tâches.

Si une tâche échoue (build cassé, accès refusé), elle ouvre une issue GitHub « Agent blogue : échec du AAAA-MM-JJ » avec l'erreur, et prévient Dennis par courriel.

La configuration des tâches cloud doit permettre de pousser sur les branches `article/*` : certains environnements limitent les pushes aux branches `claude/*`. Si on ne peut pas changer ce réglage, les branches s'appellent `claude/article-<slug>`.

## 6. Ce qui est laissé au constructeur

- Le texte exact de la section « Mode autonome » du skill.
- Les commandes exactes (`gh`, `git`) et la façon de repérer les commentaires déjà traités.
- La version de Node et la mise en cache dans la GitHub Action.
- Le format exact de l'issue d'échec.

## 7. Choix faits par Claude (à vérifier en lisant)

- Rythme et horaires : toutes les 2 semaines le mardi à 6 h, suivi quotidien à 7 h.
- Une seule PR d'article ouverte à la fois.
- Les réponses de Dennis passent par des commentaires de PR, lus une fois par jour (pas de réponse instantanée).
- `llms.txt` et le plan éditorial sont mis à jour dans la PR, pour que fusionner = tout publier d'un coup.
- La GitHub Action de vérification n'est pas obligatoire (compte gratuit) : en mode auto, l'agent attend qu'elle soit verte.
- Seuil pour proposer le mode auto : 4 articles de suite sans retouche et 6 entrées libres dans le carnet. Répondre aux questions ne compte pas comme une retouche.
- L'agent ne pousse jamais sur `main`. Le passage à « publié » dans le plan éditorial se fait dans la PR suivante.
- La date de l'article est celle du « prêt à publier », pas celle de la fusion.
- Dennis est prévenu par un courriel de l'agent, puisque GitHub ne l'avertit pas de ses propres actions.
- `humanizer-fr` est copié dans le dépôt (privé).

Décision de Dennis : le dépôt passe en privé.
