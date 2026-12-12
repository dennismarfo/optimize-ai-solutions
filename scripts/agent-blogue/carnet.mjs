// Lecture et mise à jour du carnet terrain (docs/seo/carnet-terrain.md).
// Une entrée commence par un titre `### AAAA-MM-JJ · <profil> · <thème>`.

// Motifs tolérants : espaces irréguliers ou insécables (\s les couvre), deux-points collé ou non.
const TITRE = /^### (\d{4}-\d{2}-\d{2})\s*·\s*([^·]+?)\s*·\s*(.+?)\s*$/u;
const LIGNE_UTILISEE = /^-\s*Utilisée dans\s*:(.*)$/u;

const slugs = (valeur) => {
  const v = valeur.trim();
  return v === '' || v === '(vide)' ? [] : v.split(',').map((s) => s.trim()).filter(Boolean);
};

export function lireCarnet(texte) {
  const lignes = texte.split('\n');
  const entrees = [];
  let courante = null;
  for (const ligne of lignes) {
    const m = TITRE.exec(ligne);
    if (m) {
      courante = { titre: ligne.replace(/^#+\s*/, '').trim(), date: m[1], profil: m[2].trim(), theme: m[3], lignes: [ligne] };
      entrees.push(courante);
    } else if (/^#{1,3} /.test(ligne)) {
      courante = null;
    } else if (courante) {
      courante.lignes.push(ligne);
    }
  }
  return entrees.map(({ lignes: l, ...e }) => {
    const utilisee = l.map((x) => LIGNE_UTILISEE.exec(x)).find(Boolean);
    return { ...e, texte: l.join('\n').trimEnd(), utiliseeDans: utilisee ? slugs(utilisee[1]) : [] };
  });
}

export function entreesDisponibles(entrees, profil) {
  return entrees.filter(
    (e) => (profil === 'tous' || e.profil === profil || e.profil === 'tous') && e.utiliseeDans.length < 2,
  );
}

export function marquerUtilisee(texte, titre, slug) {
  const lignes = texte.split('\n');
  const debut = lignes.findIndex((l) => TITRE.test(l) && l.replace(/^#+\s*/, '').trim() === titre);
  if (debut === -1) throw new Error(`Entrée introuvable : ${titre}`);
  let fin = lignes.findIndex((l, i) => i > debut && /^#{1,3} /.test(l));
  if (fin === -1) fin = lignes.length;
  let i = lignes.slice(debut, fin).findIndex((l) => LIGNE_UTILISEE.test(l));
  if (i === -1) {
    // Pas de ligne : on l'ajoute après la dernière ligne non vide de l'entrée.
    let dernier = fin - 1;
    while (dernier > debut && lignes[dernier].trim() === '') dernier--;
    lignes.splice(dernier + 1, 0, '- Utilisée dans : (vide)');
    i = dernier + 1 - debut;
  }
  const idx = debut + i;
  const actuels = slugs(LIGNE_UTILISEE.exec(lignes[idx])[1]);
  if (!actuels.includes(slug)) actuels.push(slug);
  lignes[idx] = `- Utilisée dans : ${actuels.join(', ')}`;
  return lignes.join('\n');
}
