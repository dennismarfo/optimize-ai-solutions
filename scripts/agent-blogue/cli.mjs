#!/usr/bin/env node
// Outils de l'agent du blogue. Chemins relatifs à la racine du dépôt (dossier courant).
// Usage :
//   node scripts/agent-blogue/cli.mjs prochain-sujet
//   node scripts/agent-blogue/cli.mjs etat-sujet <numero> "<etat>"
//   node scripts/agent-blogue/cli.mjs carnet-dispo <profil>
//   node scripts/agent-blogue/cli.mjs carnet-marquer "<titre>" <slug>
//   node scripts/agent-blogue/cli.mjs carnet-libres
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { prochainSujet, mettreEtat } from './plan.mjs';
import { lireCarnet, entreesDisponibles, marquerUtilisee } from './carnet.mjs';

const FICHIER_PLAN = join(process.cwd(), 'docs/seo/plan-editorial.md');
const FICHIER_CARNET = join(process.cwd(), 'docs/seo/carnet-terrain.md');
const [commande, ...args] = process.argv.slice(2);

const usage = () => {
  console.error('Usage :\n  node scripts/agent-blogue/cli.mjs prochain-sujet\n  node scripts/agent-blogue/cli.mjs etat-sujet <numero> "<etat>"\n  node scripts/agent-blogue/cli.mjs carnet-dispo <profil>\n  node scripts/agent-blogue/cli.mjs carnet-marquer "<titre>" <slug>\n  node scripts/agent-blogue/cli.mjs carnet-libres');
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
} else if (commande === 'carnet-dispo') {
  if (!args[0]) usage();
  console.log(JSON.stringify(entreesDisponibles(lireCarnet(readFileSync(FICHIER_CARNET, 'utf8')), args[0])));
} else if (commande === 'carnet-marquer') {
  if (!args[0] || !args[1]) usage();
  try {
    writeFileSync(FICHIER_CARNET, marquerUtilisee(readFileSync(FICHIER_CARNET, 'utf8'), args[0], args[1]));
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
} else if (commande === 'carnet-libres') {
  console.log(lireCarnet(readFileSync(FICHIER_CARNET, 'utf8')).filter((e) => e.utiliseeDans.length === 0).length);
} else {
  usage();
}
