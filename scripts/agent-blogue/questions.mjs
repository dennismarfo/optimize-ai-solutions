// Questions restantes dans un article : marqueurs [À COMPLÉTER : …] et [À ÉCRIRE : …].
// Même motif que scripts/verifier-article.mjs : casse et accents indifférents, tout le texte
// jusqu'au crochet compte. Le texte est pris après le libellé, sans « : » ni « - » en tête.
// Un marqueur sans texte renvoie son libellé.

export const questionsRestantes = (markdown) => {
  const texte = markdown.replace(/<!--[\s\S]*?-->/g, '');
  const resultat = [];
  for (const m of texte.matchAll(/\[([ÀA] (?:[ÉE]CRIRE|COMPL[ÉE]TER))([^\]]*)\]/giu)) {
    resultat.push(m[2].replace(/^[\s:-]+/u, '').trim() || m[1]);
  }
  return resultat;
};
