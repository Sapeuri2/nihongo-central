// Chaque appli montée (noyau + code propre) : clés de stockage inchangées, cache hors ligne complet,
// imports présents, et ce dont dépendent les rappels surprise (js/rappels.js, grammaire et vocabulaire).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { APPLIS, CLES_APPLI, TEXTES_NOYAU, lireCle } from '../tools/proteges.mjs';
import { CENTRAL, monter } from './outils.mjs';

const jsDu = dir => readdirSync(join(dir, 'js')).filter(f => f.endsWith('.js'));

test('noyau : les clés communes et dérivées sont toujours là, à l\'identique', () => {
  const tout = jsDu(join(CENTRAL, 'noyau')).map(f => readFileSync(join(CENTRAL, 'noyau/js', f), 'utf8')).join('\n');
  for (const t of TEXTES_NOYAU) assert.ok(tout.includes(t), `texte disparu du noyau : ${t}`);
});

for (const appli of APPLIS) {
  const dir = monter(appli);
  const lire = f => readFileSync(join(dir, f), 'utf8');

  test(`${appli} : clés de stockage et fichier Gist inchangés`, () => {
    const cfg = lire('js/config.js');
    for (const [k, v] of Object.entries(CLES_APPLI[appli])) assert.equal(lireCle(cfg, k), v, `js/config.js ${k}`);
  });

  test(`${appli} : tous les fichiers du cache hors ligne (sw.js CORE) existent`, () => {
    const core = lire('sw.js').match(/const CORE = \[([\s\S]*?)\];/)[1].match(/'([^']+)'/g).map(s => s.slice(1, -1));
    for (const f of core.filter(f => f !== './')) {
      if (f.startsWith('data/')) continue; // le contenu est dans le dépôt de l'appli
      assert.ok(existsSync(join(dir, f)), `sw.js CORE cite ${f}, absent`);
    }
  });

  test(`${appli} : chaque import JS et chaque fichier cité par index.html existe`, () => {
    for (const f of jsDu(dir)) {
      for (const m of lire(`js/${f}`).matchAll(/(?:import|export)[^'"]*?from\s+['"](\.[^'"]+)['"]/g)) {
        assert.ok(existsSync(join(dir, 'js', dirname(f), m[1])), `js/${f} importe ${m[1]}`);
      }
    }
    for (const m of lire('index.html').matchAll(/(?:src|href)="([^"#:]+)"/g)) assert.ok(existsSync(join(dir, m[1])), `index.html cite ${m[1]}`);
  });

  test(`${appli} : chaque nom importé est bien exporté par son module`, () => {
    for (const f of jsDu(dir)) {
      for (const m of lire(`js/${f}`).matchAll(/import \{([^}]+)\} from '\.\/([^']+)'/g)) {
        const cible = lire(`js/${m[2]}`);
        for (const n of m[1].split(',').map(s => s.trim()).filter(Boolean)) {
          assert.match(cible, new RegExp(`export (async function|function|const|let) ${n}\\b`), `js/${f} importe ${n} de ${m[2]}, qui ne l'exporte pas`);
        }
      }
    }
  });

  test(`${appli} : config.js ne contient que des valeurs (pas de logique)`, () => {
    const cfg = lire('js/config.js');
    assert.ok(!/\b(import|function|=>|localStorage|document)\b/.test(cfg.replace(/\/\/.*$/gm, '')), 'config.js doit rester une liste de valeurs');
  });
}

for (const appli of ['grammaire', 'vocabulaire']) {
  test(`${appli} : les rappels surprise (js/rappels.js) sont branchés et ce dont ils dépendent existe`, () => {
    const dir = monter(appli);
    const html = readFileSync(join(dir, 'index.html'), 'utf8');
    assert.ok(html.includes('src="js/rappels.js"') && html.includes('href="css/rappels.css"'), 'index.html charge js/rappels.js et css/rappels.css');
    const cfg = readFileSync(join(dir, 'js/config.js'), 'utf8');
    assert.match(cfg, /^\s*rappels: 'n\d'/m, 'config.js : rappels (niveau)');
    const text = readFileSync(join(dir, 'js/text.js'), 'utf8');
    assert.match(text, /export function esc\b/, 'js/text.js doit exporter esc');
    const css = readFileSync(join(dir, 'css/style.css'), 'utf8');
    for (const c of ['.btn', '.choice', '.fb', '.blank', '.top', '.gear']) assert.ok(css.includes(c), `classe ${c} utilisée par les rappels`);
    assert.ok(!existsSync(join(dir, 'js/memo.js')), 'l\'ancienne bulle い/な/て (js/memo.js) a disparu');
  });
}

for (const appli of ['kanji', 'exo']) {
  test(`${appli} : pas de rappels surprise`, () => {
    const dir = monter(appli);
    assert.ok(!readFileSync(join(dir, 'index.html'), 'utf8').includes('rappels'), 'index.html ne charge pas les rappels');
    assert.ok(!/^\s*rappels:/m.test(readFileSync(join(dir, 'js/config.js'), 'utf8')), 'config.js sans rappels');
  });
}
