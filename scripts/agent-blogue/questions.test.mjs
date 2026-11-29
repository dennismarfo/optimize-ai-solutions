import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { questionsRestantes } from './questions.mjs';

test('questionsRestantes trouve les deux marqueurs', () => {
  const md = 'Texte [À COMPLÉTER : Quelle phrase avez-vous entendue ?] suite.\n\nPuis [À ÉCRIRE] ici.';
  const q = questionsRestantes(md);
  assert.equal(q.length, 2);
  assert.equal(q[0], 'Quelle phrase avez-vous entendue ?');
  assert.equal(q[1], 'À ÉCRIRE');
});

test('questionsRestantes ignore les commentaires HTML', () => {
  assert.deepEqual(questionsRestantes('<!-- [À ÉCRIRE : note] -->\nTexte propre.'), []);
});

test('questionsRestantes retourne [] pour l\'article publié', () => {
  const md = readFileSync('src/content/blog/cartographier-administratif-pme.md', 'utf8');
  assert.deepEqual(questionsRestantes(md), []);
});
