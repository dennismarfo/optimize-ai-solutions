// Questions restantes dans un article : marqueurs [À COMPLÉTER : …] et [À ÉCRIRE : …].
// Même motif que scripts/verifier-article.mjs. Un marqueur sans texte renvoie son libellé.

export const questionsRestantes = (markdown) => {
  const texte = markdown.replace(/<!--[\s\S]*?-->/g, '');
  const resultat = [];
  for (const m of texte.matchAll(/\[(À (?:ÉCRIRE|COMPLÉTER))\s*(?::([^\]]*))?\]/g)) {
    resultat.push((m[2] ?? '').trim() || m[1]);
  }
  return resultat;
};
