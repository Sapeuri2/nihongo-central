// Non-régression visuelle et de stockage : joue un scénario fixe dans Chromium (format téléphone) et enregistre
// le HTML de chaque écran et tout le localStorage à la fin. Heure et hasard sont figés : deux versions du code
// qui se comportent pareil donnent exactement le même fichier.
//
//   node tests/instantanes.mjs <appli> <dossier central (noyau/ + applis/)> <sortie.json>
// Le contenu (data/) est pris dans le dépôt de l'appli : $DEPOTS/nihongo-<appli> (par défaut à côté de nihongo-central).
// Exemple (avant / après un découpage du code) :
//   git worktree add /tmp/avant <commit> && node tests/instantanes.mjs kanji /tmp/avant /tmp/kanji-avant.json
//   node tests/instantanes.mjs kanji . /tmp/kanji-apres.json && cmp /tmp/kanji-avant.json /tmp/kanji-apres.json
import { createRequire } from 'node:module';
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLES_APPLI } from '../tools/proteges.mjs';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const [appli, centralArg, sortie] = process.argv.slice(2);
if (!appli || !centralArg || !sortie) { console.error('usage : node tests/instantanes.mjs <appli> <dossier central> <sortie.json>'); process.exit(2); }
const CENTRAL = resolve(centralArg);
const DEPOTS = process.env.DEPOTS || join(fileURLToPath(new URL('../', import.meta.url)), '..');
const depot = join(DEPOTS, `nihongo-${appli}`);
const KEYS = CLES_APPLI[appli];

// Appli montée : contenu du dépôt + code du dossier central donné.
const dir = mkdtempSync(join(tmpdir(), `inst-${appli}-`));
cpSync(depot, dir, { recursive: true, filter: s => !s.includes('/.git') });
cpSync(join(CENTRAL, 'noyau'), dir, { recursive: true });
cpSync(join(CENTRAL, 'applis', appli), dir, { recursive: true });

// Progression de départ fabriquée depuis le contenu : environ un tiers des leçons faites, tests et examens
// passés jusque-là, exercices dans différentes boîtes (certains à revoir), une « Ma liste » de 5 mots.
const read = p => JSON.parse(readFileSync(join(dir, p), 'utf8'));
const man = read('data/manifest.json');
const blocks = man.blocks.map(read);
const T0 = Date.UTC(2026, 10, 10, 9, 0, 0);
const DAY = 86400000;
const lessons = {}; const tests = {}; const items = {};
const nbBlocs = Math.max(1, Math.floor(blocks.length / 3));
let k = 0;
blocks.slice(0, nbBlocs).forEach((b, bi) => {
  for (const l of b.lessons) {
    lessons[l.id] = { done: true, best: 0.8 + (k % 3) * 0.05, t: T0 - (100 - k) * DAY / 4 };
    for (const ex of l.exercises || []) {
      const box = k++ % 5;
      items[ex.id] = { box, due: T0 + (box - 2) * DAY, seen: box + 1, ok: box, ko: k % 2, t: T0 - (k % 50) * 3600000 };
    }
  }
  tests[b.id] = { passed: true, best: 0.9, attempts: 1, t: T0 - (20 - bi) * DAY };
  if ((bi + 1) % (man.miniExamEvery || 99) === 0 && (bi + 1) % (man.examEvery || 4) !== 0) tests[`mini-${b.id}`] = { passed: true, best: 0.85, attempts: 1, t: T0 - 5 * DAY };
  if ((bi + 1) % (man.examEvery || 4) === 0) tests[`exam-${b.id}`] = { passed: true, best: 0.85, attempts: 1, t: T0 - 5 * DAY };
});
// Leçon en cours à moitié travaillée.
const cur = blocks[nbBlocs]?.lessons[0];
const etat = { v: 1, resetAt: 0, lessons, tests, items, settings: { furigana: true, t: T0 - DAY }, stats: { streak: 4, best: 17, t: T0 - DAY } };
const liste = { v: 1, items: {}, supprimes: { '犬': T0 - 9 * DAY } };
const mots = [['{日本|にほん}', 'にほん', 'Japon'], ['{学生|がくせい}', 'がくせい', 'étudiant'], ['{電車|でんしゃ}', 'でんしゃ', 'train'], ['{雨|あめ}', 'あめ', 'pluie'], ['{先生|せんせい}', 'せんせい', 'professeur']];
mots.forEach(([jp, kana, fr], i) => {
  const id = jp.replace(/\{([^|]+)\|[^}]+\}/g, '$1');
  liste.items[id] = { id, jp, kana, fr, app: [appli], src: 'test', at: T0 - (10 - i) * DAY, log: i % 2 ? [[T0 - 3 * DAY, 1], [T0 - 2 * DAY, 0]] : [[T0 - 5 * DAY, 1]] };
});

const PORT = 8870 + ['grammaire', 'vocabulaire', 'kanji'].indexOf(appli);
const server = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: dir, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' });
await ctx.addInitScript(({ KEYS, etat, liste }) => {
  // Hasard reproductible (mulberry32).
  let a = 123456789;
  Math.random = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  if (!sessionStorage.getItem('init')) {
    sessionStorage.setItem('init', '1');
    localStorage.clear();
    localStorage.setItem(KEYS.storageKey, JSON.stringify(etat));
    localStorage.setItem('nihongo-ma-liste-v1', JSON.stringify(liste));
    localStorage.setItem('nv-rappels-v1', '{"freq":"jamais"}');
    localStorage.setItem('ng-rappels-v1', '{"freq":"jamais"}');
  }
}, { KEYS, etat, liste });
const page = await ctx.newPage();
// Horloge entièrement simulée : l'heure n'avance (et les minuteries ne partent) que quand le scénario le dit.
await page.clock.install({ time: T0 - 1000 });
await page.clock.pauseAt(T0);
const errs = [];
page.on('pageerror', e => errs.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !/rappels-n\d\.json|\/nihongo-kanji\/data\//.test(m.location()?.url || '')) errs.push(m.text()); });
page.on('dialog', d => d.accept());

const out = { appli, ecrans: [], erreurs: errs };
const items0 = {};
for (const b of blocks) {
  for (const l of b.lessons) for (const e of l.exercises || []) items0[e.id] = e;
  for (const e of [...(b.test || []), ...(b.examTest || [])]) items0[e.id] = e;
}
for (const f of man.focus || []) for (const e of read(f).exercises || []) items0[e.id] = e;

async function snap(nom) {
  await page.waitForTimeout(50);
  const html = await page.evaluate(() => {
    const clone = document.body.cloneNode(true);
    return { body: clone.innerHTML, classes: document.body.className, hash: location.hash, scrollY: window.scrollY };
  });
  out.ecrans.push({ nom, ...html });
}
const go = async h => { await page.evaluate(x => { location.hash = x; }, h); await page.waitForTimeout(80); };
const click = async sel => {
  try { await page.click(sel, { timeout: 5000 }); } catch (e) { throw new Error(`clic impossible sur ${sel} (écran ${await page.evaluate(() => location.hash)}, dernier instantané : ${out.ecrans.at(-1)?.nom})`); }
  await page.waitForTimeout(80);
};

async function repondre(n, rate = []) {
  for (let i = 0; i < n && await page.$('.exercise'); i++) {
    const id = await page.getAttribute('.exercise', 'data-id');
    const it = items0[id] || null;
    const faux = rate.includes(i);
    if (!it || it.type === 'choice') {
      // Question générée (Ma liste) : la bonne réponse est le choix d'indice 0.
      const a = it ? it.a : 0;
      const nb = await page.$$eval('[data-act="pick"]', x => x.length);
      await click(`[data-act="pick"][data-i="${faux ? (a + 1) % nb : a}"]`);
    } else {
      const order = it.tokens.map((_, j) => j);
      for (const j of faux ? order.reverse() : order) await click(`.bank [data-act="place"][data-i="${j}"]`);
      await click('[data-act="check"]');
    }
    await snap(`réponse ${i + 1} (${faux ? 'fausse' : 'juste'}) ${id}`);
    if (await page.$('[data-act="next"]')) await click('[data-act="next"]');
    else { await page.clock.runFor(1000); await page.waitForTimeout(80); } // suite automatique (autoNext)
  }
}

try {
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForSelector('.hero');
  await snap('accueil');
  await go('#/reglages'); await snap('réglages');
  await go('#/liste'); await snap('ma liste');
  await page.selectOption('[data-act="liste-sort"]', 'missed'); await snap('ma liste triée');
  await go(`#/lecon/${blocks[0].lessons[0].id}`); await snap('leçon 1');
  await go('#/');
  await click('.hero [data-act="step"]'); await snap(`leçon en cours ${cur?.id}`);
  await click('[data-act="lesson-ex"]'); await snap('série : 1re question');
  await repondre(60, [1, 4, 7]);
  await snap('résultat de la leçon');
  if (await page.$('[data-act="drill"]')) { await click('[data-act="drill"]'); await snap('entraînement ciblé'); await repondre(3, [0]); await click('[data-act="quit"]'); }
  await go('#/'); await snap('accueil après la leçon');
  await click('.hero [data-act="review"]'); await snap('révisions');
  await repondre(2, [1]);
  // Série interrompue : rechargement → « Série en cours » sur l'accueil.
  await page.reload(); await page.waitForSelector('#app');
  await go('#/'); await snap('accueil avec série en cours');
  await click('[data-act="resume"]'); await snap('reprise de la série');
  await click('[data-act="quit"]');
  // Étoile après une réponse, puis Ma liste.
  await go('#/'); await click('.hero [data-act="review"]');
  await repondre(1, [0]);
  // repondre a déjà avancé : on rejoue une réponse fausse pour garder le retour à l'écran.
  if (await page.$('.exercise')) {
    const id = await page.getAttribute('.exercise', 'data-id'); const it = items0[id];
    if (it?.type === 'choice') { await click(`[data-act="pick"][data-i="${(it.a + 1) % it.choices.length}"]`); }
    if (await page.$('.fb [data-act="star"]')) { await click('.fb [data-act="star"]'); await snap('étoile ajoutée'); }
  }
  await click('[data-act="quit"]');
  await go('#/liste'); await snap('ma liste après étoile');
  await click('[data-act="liste-go"]'); await snap('révision de ma liste');
  await repondre(3, [1]);
  await click('[data-act="quit"]');
  // Furigana masqués.
  await click('.top [data-act="furi-toggle"]'); await go('#/'); await snap('accueil sans furigana');
  await click('.top [data-act="furi-toggle"]');
  // Points clés : antisèche et défi éclair, s'il y en a.
  if (await page.$('.bubble:not([hidden])')) { await click('.bubble'); await snap('antisèche'); await page.keyboard.press('Escape'); }
  if (await page.$('[data-act="focus-go"]')) { await click('[data-act="focus-go"]'); await snap('défi éclair'); await repondre(2, [0]); await click('[data-act="quit"]'); }
  // Clavier : chiffres et Entrée.
  await go('#/'); await click('.hero [data-act="review"]');
  await page.keyboard.press('1'); await page.waitForTimeout(80); await snap('réponse au clavier');
  await page.keyboard.press('Enter'); await page.waitForTimeout(80); await snap('Entrée');
  await click('[data-act="quit"]');
} catch (e) {
  errs.push(`SCÉNARIO : ${e.message.split('\n')[0]}`);
  await snap('ÉCHEC du scénario').catch(() => {});
}
out.stockage = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)])));
await browser.close();
server.kill();
writeFileSync(sortie, `${JSON.stringify(out, null, 1)}\n`);
console.log(`${appli} : ${out.ecrans.length} écrans, ${Object.keys(out.stockage).length} clés stockées, erreurs : ${errs.length ? errs.join(' | ') : 'aucune'}`);
process.exit(errs.length ? 1 : 0);
