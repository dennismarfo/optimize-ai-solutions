#!/usr/bin/env node
// Outils de l'agent du blogue. Chemins relatifs à la racine du dépôt (dossier courant).
// Usage :
//   node scripts/agent-blogue/cli.mjs prochain-sujet
//   node scripts/agent-blogue/cli.mjs etat-sujet <numero> "<etat>"
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { prochainSujet, mettreEtat } from './plan.mjs';

const FICHIER_PLAN = join(process.cwd(), 'docs/seo/plan-editorial.md');
const [commande, ...args] = process.argv.slice(2);

const usage = () => {
  console.error('Usage :\n  node scripts/agent-blogue/cli.mjs prochain-sujet\n  node scripts/agent-blogue/cli.mjs etat-sujet <numero> "<etat>"');
  process.exit(2);
};

if (commande === 'prochain-sujet') {
  console.log(JSON.stringify(prochainSujet(readFileSync(FICHIER_PLAN, 'utf8'))));
} else if (commande === 'etat-sujet') {
  const numero = Number(args[0]);
  if (!Number.isInteger(numero) || !args[1]) usage();
  try {
    writeFileSync(FICHIER_PLAN, mettreEtat(readFileSync(FICHIER_PLAN, 'utf8'), numero, args[1]));
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
} else {
  usage();
}
