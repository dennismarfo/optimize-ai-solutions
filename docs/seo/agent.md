# Interrupteur de l'agent du blogue

Seul Dennis change `actif` et `mode`. L'agent ne touche qu'à `compteur`.

actif: oui
mode: revue          # revue | auto
rythme: 14 jours
compteur: 0

## Mode auto

En mode auto, la PR est fusionnée (squash) seulement si toutes ces conditions sont réunies :

- aucune question pour Dennis ;
- au moins une entrée du carnet utilisée (l'article contient du vécu) ;
- aucune affirmation réglementaire sans lien vers une source officielle ;
- la vérification GitHub est terminée et verte (l'agent attend le résultat ; s'il n'est pas prêt, le passage suivant réessaie).

Sinon, la PR reste en mode revue pour cet article, et l'agent le dit dans la PR.

## Quand passer en auto

La décision revient à Dennis seul, l'agent ne la prend jamais. Il signale seulement le moment : quand le compteur atteint 4 et que le carnet compte au moins 6 entrées non utilisées, il le dit dans la PR suivante.

Le compteur est le nombre d'articles fusionnés à la suite sans retouche de Dennis. Répondre aux questions de l'agent ne compte pas comme une retouche. Comptent comme retouche : un commit de Dennis qui modifie le texte, ou un commentaire qui demande un changement.
