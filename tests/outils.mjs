// Outils des tests : monter une appli (noyau + code propre) dans un dossier temporaire,
// et simuler le localStorage du navigateur.
import { cpSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const CENTRAL = fileURLToPath(new URL('../', import.meta.url));

export function monter(appli) {
  const dir = mkdtempSync(join(tmpdir(), `nihongo-${appli}-`));
  cpSync(join(CENTRAL, 'noyau'), dir, { recursive: true });
  cpSync(join(CENTRAL, 'applis', appli), dir, { recursive: true });
  return dir;
}

export function fauxStockage(init = {}) {
  const m = new Map(Object.entries(init));
  globalThis.localStorage = {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: k => { m.delete(k); },
  };
  return m;
}

export const charger = (dir, f) => import(pathToFileURL(join(dir, f)).href);

// JSON aux clés triées (comme sync.js) : deux résultats égaux ont le même texte.
export function canon(v) {
  if (Array.isArray(v)) return `[${v.map(canon).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
}
