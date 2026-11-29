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

test('questionsRestantes accepte un tiret après le libellé', () => {
  assert.deepEqual(questionsRestantes('Texte [À ÉCRIRE - détail] fin.'), ['détail']);
});

test('questionsRestantes garde le texte qui suit le libellé sans deux-points', () => {
  assert.deepEqual(questionsRestantes('Texte [À COMPLÉTER ?] fin.'), ['?']);
});

test('questionsRestantes ignore la casse', () => {
  assert.deepEqual(questionsRestantes('Texte [à compléter : x] fin.'), ['x']);
});

test('questionsRestantes tolère l\'absence d\'accents', () => {
  assert.deepEqual(questionsRestantes('Texte [A COMPLETER : y] et [A ECRIRE] fin.'), ['y', 'A ECRIRE']);
});
