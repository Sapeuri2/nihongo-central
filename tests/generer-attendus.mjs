// Calcule les résultats de référence (tests/attendus/*.json) avec le noyau ACTUEL.
// À ne relancer que pour un changement de comportement voulu, expliqué dans MOTEUR.md :
// les références protègent la fusion de la progression et de Ma liste.
//   node tests/generer-attendus.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { CENTRAL, monter, fauxStockage, charger } from './outils.mjs';
import { PROG, LISTE, CAS_PROG, CAS_LISTE } from './donnees.mjs';

fauxStockage();
const dir = monter('grammaire');
const S = await charger(dir, 'js/state.js');
const L = await charger(dir, 'js/liste.js');
const pick = (src, k) => (k == null ? null : structuredClone(src[k]));

const out = { progression: {}, liste: {}, anki: {} };
for (const [nom, a, b] of CAS_PROG) out.progression[nom] = S.merge(pick(PROG, a), pick(PROG, b));
for (const [nom, a, b] of CAS_LISTE) out.liste[nom] = L.merge(pick(LISTE, a), pick(LISTE, b));
L.replace(out.liste['pc+tel']);
out.anki['pc+tel'] = L.toAnki();
out.texte = { 'pc+tel': L.toText() };

mkdirSync(join(CENTRAL, 'tests/attendus'), { recursive: true });
writeFileSync(join(CENTRAL, 'tests/attendus/fusions.json'), `${JSON.stringify(out, null, 1)}\n`);
console.log('tests/attendus/fusions.json écrit.');
