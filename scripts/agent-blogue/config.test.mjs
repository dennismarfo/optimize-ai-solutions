import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lireConfig, ecrireCompteur } from './config.mjs';

test('lireConfig lit le fichier type', () => {
  const texte = 'Dennis seul change actif et mode.\n\nactif: oui\nmode: revue   # revue | auto\nrythme: 14 jours\n';
  assert.deepEqual(lireConfig(texte), { actif: true, mode: 'revue', rythme: 14, compteur: 0 });
});

test('lireConfig vaut inactif sur un texte vide ou invalide', () => {
  assert.equal(lireConfig('').actif, false);
  assert.equal(lireConfig('n importe quoi').actif, false);
});

test('lireConfig ramène un mode inconnu à revue', () => {
  assert.equal(lireConfig('actif: oui\nmode: turbo').mode, 'revue');
  assert.equal(lireConfig('actif: oui\nmode: auto').mode, 'auto');
});

test('lireConfig lit le compteur', () => {
  assert.equal(lireConfig('compteur: 3  # articles').compteur, 3);
});

test('ecrireCompteur ajoute puis remplace la ligne', () => {
  const ajoute = ecrireCompteur('actif: oui\n', 2);
  assert.equal(lireConfig(ajoute).compteur, 2);
  const remplace = ecrireCompteur(ajoute, 5);
  assert.equal(lireConfig(remplace).compteur, 5);
  assert.equal(remplace.match(/^compteur:/gm).length, 1);
  assert.equal(lireConfig(remplace).actif, true);
});
