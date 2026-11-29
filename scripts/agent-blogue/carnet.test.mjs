import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lireCarnet, entreesDisponibles, marquerUtilisee } from './carnet.mjs';

const entree = ({ date = '2026-11-29', profil = 'bureau', theme = 'relance des documents clients', utilisee = '(vide)' } = {}) => `### ${date} · ${profil} · ${theme}
- Constat : une comptable relance chaque client 3 ou 4 fois en mars.
- Phrase entendue : « Je passe mes soirées à courir après des documents. »
- Ce qu'on a recommandé : une seule liste de pièces par client.
- Ordre de grandeur (estimé par le client) : environ 5 h par semaine.
- Utilisée dans : ${utilisee}
`;

const carnet = (...entrees) => `# Carnet terrain\n\nMode d'emploi.\n\n${entrees.join('\n')}`;

test('lireCarnet lit une entrée complète', () => {
  const [e] = lireCarnet(carnet(entree()));
  assert.equal(e.titre, '2026-11-29 · bureau · relance des documents clients');
  assert.equal(e.date, '2026-11-29');
  assert.equal(e.profil, 'bureau');
  assert.equal(e.theme, 'relance des documents clients');
  assert.deepEqual(e.utiliseeDans, []);
  assert.match(e.texte, /Constat : une comptable/);
  assert.match(e.texte, /Utilisée dans/);
});

test('lireCarnet lit plusieurs slugs', () => {
  const [e] = lireCarnet(carnet(entree({ utilisee: 'a-b, c-d' })));
  assert.deepEqual(e.utiliseeDans, ['a-b', 'c-d']);
});

test('lireCarnet sépare les entrées', () => {
  const entrees = lireCarnet(carnet(entree(), entree({ profil: 'sites', theme: 'autre' })));
  assert.equal(entrees.length, 2);
  assert.equal(entrees[1].profil, 'sites');
  assert.doesNotMatch(entrees[0].texte, /autre/);
});

test('entreesDisponibles garde le profil demandé et les entrées tous', () => {
  const entrees = lireCarnet(carnet(
    entree({ profil: 'bureau', theme: 'a' }),
    entree({ profil: 'sites', theme: 'b' }),
    entree({ profil: 'tous', theme: 'c' }),
  ));
  assert.deepEqual(entreesDisponibles(entrees, 'bureau').map((e) => e.theme), ['a', 'c']);
  assert.deepEqual(entreesDisponibles(entrees, 'tous').map((e) => e.theme), ['a', 'b', 'c']);
});

test('entreesDisponibles retourne [] sans entrée du profil', () => {
  const entrees = lireCarnet(carnet(entree({ profil: 'bureau' })));
  assert.deepEqual(entreesDisponibles(entrees, 'sites'), []);
});

test('entreesDisponibles exclut une entrée utilisée deux fois', () => {
  const entrees = lireCarnet(carnet(
    entree({ theme: 'a', utilisee: 's1, s2' }),
    entree({ theme: 'b', utilisee: 's1' }),
  ));
  assert.deepEqual(entreesDisponibles(entrees, 'bureau').map((e) => e.theme), ['b']);
});

test('marquerUtilisee remplace (vide) puis ajoute à la suite', () => {
  const t0 = carnet(entree());
  const titre = '2026-11-29 · bureau · relance des documents clients';
  const t1 = marquerUtilisee(t0, titre, 's1');
  assert.match(t1, /- Utilisée dans : s1\n/);
  const t2 = marquerUtilisee(t1, titre, 's2');
  assert.match(t2, /- Utilisée dans : s1, s2\n/);
  assert.doesNotMatch(t2, /\(vide\)/);
});

test('marquerUtilisee ne duplique pas un slug', () => {
  const titre = '2026-11-29 · bureau · relance des documents clients';
  const t = marquerUtilisee(carnet(entree({ utilisee: 's1' })), titre, 's1');
  assert.match(t, /- Utilisée dans : s1\n/);
  assert.doesNotMatch(t, /s1, s1/);
});

test('marquerUtilisee ne touche que l\'entrée visée', () => {
  const t = marquerUtilisee(carnet(entree({ theme: 'a' }), entree({ theme: 'b' })), '2026-11-29 · bureau · b', 's1');
  const [a, b] = lireCarnet(t);
  assert.deepEqual(a.utiliseeDans, []);
  assert.deepEqual(b.utiliseeDans, ['s1']);
});

test('marquerUtilisee lève une erreur si le titre est introuvable', () => {
  assert.throws(() => marquerUtilisee(carnet(entree()), 'inconnu', 's1'), /introuvable/);
});

test('le vrai carnet se lit (structure seulement)', () => {
  const entrees = lireCarnet(readFileSync('docs/seo/carnet-terrain.md', 'utf8'));
  assert.ok(entrees.length >= 1);
  for (const e of entrees) {
    assert.match(e.texte, /^- Constat : \S/m, e.titre);
  }
});

const sansUtilisee = (theme) => `### 2026-11-29 · bureau · ${theme}
- Constat : un constat.
- Phrase entendue :
`;

test('marquerUtilisee ajoute la ligne Utilisée dans si elle manque', () => {
  const t = marquerUtilisee(carnet(sansUtilisee('a'), entree({ theme: 'b' })), '2026-11-29 · bureau · a', 's1');
  const [a, b] = lireCarnet(t);
  assert.deepEqual(a.utiliseeDans, ['s1']);
  assert.deepEqual(b.utiliseeDans, []);
  assert.match(t, /- Phrase entendue :\n- Utilisée dans : s1\n/);
});

test('marquerUtilisee ajoute la ligne avant les lignes vides qui suivent l\'entrée', () => {
  const t = marquerUtilisee(carnet(`${sansUtilisee('a')}\n\n`, entree({ theme: 'b' })), '2026-11-29 · bureau · a', 's1');
  assert.match(t, /- Phrase entendue :\n- Utilisée dans : s1\n\n/);
  assert.deepEqual(lireCarnet(t).map((e) => e.utiliseeDans), [['s1'], []]);
});

test('marquerUtilisee ajoute la ligne à la dernière entrée du fichier', () => {
  const t = marquerUtilisee(carnet(entree({ theme: 'b' }), sansUtilisee('a').trimEnd()), '2026-11-29 · bureau · a', 's1');
  assert.deepEqual(lireCarnet(t).map((e) => e.utiliseeDans), [[], ['s1']]);
  assert.ok(t.trimEnd().endsWith('- Utilisée dans : s1'));
});

test('lireCarnet et marquerUtilisee tolèrent « Utilisée dans: » sans espace avant les deux-points', () => {
  const t0 = carnet(entree({ theme: 'a', utilisee: 's0' }).replace('- Utilisée dans : s0', '- Utilisée dans: s0'));
  assert.deepEqual(lireCarnet(t0)[0].utiliseeDans, ['s0']);
  const t1 = marquerUtilisee(t0, '2026-11-29 · bureau · a', 's1');
  assert.equal(t1.match(/Utilisée dans/g).length, 1);
  assert.deepEqual(lireCarnet(t1)[0].utiliseeDans, ['s0', 's1']);
});

test('lireCarnet et marquerUtilisee tolèrent les espaces insécables', () => {
  const nbsp = '\u00a0';
  const t0 = carnet(entree({ theme: 'a', utilisee: 's0' })
    .replace('- Utilisée dans : s0', `-${nbsp}Utilisée dans${nbsp}: s0`)
    .replace('2026-11-29 · bureau · a', `2026-11-29${nbsp}·${nbsp}bureau${nbsp}·${nbsp}a`));
  const [e] = lireCarnet(t0);
  assert.equal(e.profil, 'bureau');
  assert.equal(e.theme, 'a');
  assert.deepEqual(e.utiliseeDans, ['s0']);
  const t1 = marquerUtilisee(t0, e.titre, 's1');
  assert.equal(t1.match(/Utilisée dans/g).length, 1);
  assert.deepEqual(lireCarnet(t1)[0].utiliseeDans, ['s0', 's1']);
});

test('lireCarnet tolère des espaces irréguliers autour des points médians', () => {
  const [e] = lireCarnet(carnet(entree().replace('2026-11-29 · bureau · relance', '2026-11-29 ·bureau  · relance')));
  assert.equal(e.profil, 'bureau');
  assert.equal(e.theme, 'relance des documents clients');
});
