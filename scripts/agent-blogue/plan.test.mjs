import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prochainSujet, mettreEtat } from './plan.mjs';

const plan = ({ e1 = 'publié 2026-10-30 (/blog/cartographier-administratif-pme)', e2 = 'à écrire', e3 = 'à écrire' } = {}) => `# Plan

## 2. Piliers

| Pilier | Profil | Article | État |
|---|---|---|---|
| A | tous | Cartographier l'administratif d'une PME : par où commencer | publié 2026-10-30 |
| B | bureau | Organiser son cabinet avant d'embaucher ses premiers employés | à écrire |

## 3. Sujets, dans l'ordre

| # | Sujet (question réelle) | Profil | Pilier | État |
|---|---|---|---|---|
| 1 | Cartographier l'administratif d'une PME : par où commencer ? | tous | A | ${e1} |
| 2 | Comment relancer les documents des clients sans y passer ses soirées ? | bureau | B | ${e2} |
| 3 | Comment arrêter de répondre aux mêmes questions RH ? | sites | A | ${e3} |
| 4 | Organiser son cabinet avant d'embaucher ses premiers employés | bureau | B | à écrire |

## 4. Suite
| x | y |
`;

test('prochainSujet saute les sujets publiés', () => {
  assert.deepEqual(prochainSujet(plan()), {
    numero: 2,
    sujet: 'Comment relancer les documents des clients sans y passer ses soirées ?',
    profil: 'bureau',
    pilier: 'B',
  });
});

test('prochainSujet prend aussi un brouillon', () => {
  assert.equal(prochainSujet(plan({ e2: 'brouillon' })).numero, 2);
});

test('prochainSujet retourne null quand tout est publié', () => {
  const tout = plan({ e2: 'publié 2026-11-01', e3: 'publié 2026-11-02' }).replace(
    /\| 4 \|(.*)\| à écrire \|/,
    '| 4 |$1| publié 2026-11-03 |',
  );
  assert.equal(prochainSujet(tout), null);
});

test('prochainSujet ignore un sujet en revue', () => {
  assert.equal(prochainSujet(plan({ e2: 'en revue (PR #12)' })).numero, 3);
});

test('mettreEtat change la ligne du sujet', () => {
  const avant = plan();
  const apres = mettreEtat(avant, 2, 'en revue (PR #12)');
  const a = avant.split('\n');
  const b = apres.split('\n');
  assert.equal(a.length, b.length);
  const diff = b.map((l, i) => i).filter((i) => a[i] !== b[i]);
  assert.equal(diff.length, 1);
  assert.ok(b[diff[0]].startsWith('| 2 |'));
  assert.ok(b[diff[0]].includes('| en revue (PR #12) |'));
});

test('mettreEtat met aussi à jour le pilier', () => {
  const apres = mettreEtat(plan(), 4, 'en revue (PR #7)');
  const ligneB = apres.split('\n').find((l) => l.startsWith('| B | bureau |'));
  assert.ok(ligneB.endsWith('| en revue (PR #7) |'));
  const ligneA = apres.split('\n').find((l) => l.startsWith('| A | tous |'));
  assert.ok(ligneA.endsWith('| publié 2026-10-30 |'));
});

test('mettreEtat lève une erreur pour un numéro absent', () => {
  assert.throws(() => mettreEtat(plan(), 99, 'x'));
});

test('le vrai plan éditorial se lit (structure seulement)', () => {
  const reel = readFileSync('docs/seo/plan-editorial.md', 'utf8');
  const s = prochainSujet(reel);
  if (s === null) return;
  assert.equal(typeof s.numero, 'number');
  assert.ok(Number.isInteger(s.numero) && s.numero > 0);
  assert.ok(['sites', 'bureau', 'tous'].includes(s.profil), s.profil);
});
