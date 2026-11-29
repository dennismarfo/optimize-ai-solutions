// Lecture et mise à jour de docs/seo/agent.md (lignes `cle: valeur`, commentaires après `#`).

const lireValeurs = (texte) => {
  const valeurs = {};
  for (const ligne of texte.split('\n')) {
    const m = ligne.replace(/#.*$/, '').match(/^\s*([a-zé]+)\s*:\s*(.*?)\s*$/i);
    if (m) valeurs[m[1].toLowerCase()] = m[2];
  }
  return valeurs;
};

const entier = (valeur, defaut) => {
  const m = /^\d+/.exec(valeur ?? '');
  return m ? Number(m[0]) : defaut;
};

export const lireConfig = (texte) => {
  const v = lireValeurs(texte);
  return {
    actif: (v.actif ?? '').toLowerCase() === 'oui',
    mode: (v.mode ?? '').toLowerCase() === 'auto' ? 'auto' : 'revue',
    rythme: entier(v.rythme, 14),
    compteur: entier(v.compteur, 0),
  };
};

export const ecrireCompteur = (texte, n) => {
  const ligne = /^compteur:.*$/m;
  if (ligne.test(texte)) return texte.replace(ligne, `compteur: ${n}`);
  return `${texte}${texte === '' || texte.endsWith('\n') ? '' : '\n'}compteur: ${n}\n`;
};
