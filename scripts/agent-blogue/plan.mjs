// Lecture et mise à jour du plan éditorial (docs/seo/plan-editorial.md).
// Les lignes non modifiées du tableau sont conservées telles quelles, espaces compris.

// Bornes (indices de lignes, fin exclue) du tableau situé sous le titre « ## <prefixe> ».
function tableauSection(lignes, prefixe) {
  const debut = lignes.findIndex((l) => l.startsWith(`## ${prefixe}`));
  if (debut === -1) return [];
  let fin = lignes.findIndex((l, i) => i > debut && l.startsWith('## '));
  if (fin === -1) fin = lignes.length;
  const indices = [];
  for (let i = debut + 1; i < fin; i++) if (lignes[i].trimStart().startsWith('|')) indices.push(i);
  return indices;
}

const cellules = (ligne) => ligne.split('|');
const texte = (cellule) => cellule.trim();
const estSujet = (ligne) => /^\d+$/.test(texte(cellules(ligne)[1] ?? ''));

export function prochainSujet(plan) {
  const lignes = plan.split('\n');
  for (const i of tableauSection(lignes, '3.')) {
    if (!estSujet(lignes[i])) continue;
    const c = cellules(lignes[i]).map(texte);
    if (/^(à écrire|brouillon)/.test(c[5])) {
      return { numero: Number(c[1]), sujet: c[2], profil: c[3], pilier: c[4] };
    }
  }
  return null;
}

export function mettreEtat(plan, numero, etat) {
  const lignes = plan.split('\n');
  const i = tableauSection(lignes, '3.').find((n) => estSujet(lignes[n]) && Number(texte(cellules(lignes[n])[1])) === numero);
  if (i === undefined) throw new Error(`Sujet ${numero} introuvable dans la section 3 du plan.`);

  const c = cellules(lignes[i]);
  const sujet = texte(c[2]).replace(/\s*\?$/, '');
  c[5] = ` ${etat} `;
  lignes[i] = c.join('|');

  // Le même texte peut être l'article d'un pilier : son état suit.
  for (const j of tableauSection(lignes, '2.')) {
    const p = cellules(lignes[j]);
    if (p.length >= 6 && texte(p[3]).replace(/\s*\?$/, '') === sujet) {
      p[4] = ` ${etat} `;
      lignes[j] = p.join('|');
    }
  }
  return lignes.join('\n');
}
