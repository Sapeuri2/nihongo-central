// Test navigateur des fonctions de l'interface (format téléphone), sur une appli montée :
// contenu du dépôt de l'appli + code de nihongo-central. Ne touche à aucune vraie progression.
//   node tests/fonctions.mjs <appli>          (dépôts des applis : $DEPOTS/nihongo-<appli>, par défaut à côté)
// Vérifie : défilement (haut de page, retour à l'étape touchée), « Leçon suivante », 📌 Ma liste
// (champ star, lecture unique, sens des tableaux), ⭐ leçons, bouton FR, débordements à 412 et 360 px.
import { createRequire } from 'node:module';
import { cpSync, mkdtempSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLES_APPLI } from '../tools/proteges.mjs';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const appli = process.argv[2];
if (!CLES_APPLI[appli]) { console.error('usage : node tests/fonctions.mjs <grammaire|vocabulaire|kanji>'); process.exit(2); }
const CENTRAL = fileURLToPath(new URL('../', import.meta.url));
const depot = join(process.env.DEPOTS || join(CENTRAL, '..'), `nihongo-${appli}`);
const KEY = CLES_APPLI[appli].storageKey;

const dir = mkdtempSync(join(tmpdir(), `fonc-${appli}-`));
cpSync(depot, dir, { recursive: true, filter: s => !s.includes('/.git') });
cpSync(join(CENTRAL, 'noyau'), dir, { recursive: true });
cpSync(join(CENTRAL, 'applis', appli), dir, { recursive: true });

const read = p => JSON.parse(readFileSync(join(dir, p), 'utf8'));
const man = read('data/manifest.json');
const blocks = man.blocks.map(read);
const lessons = blocks.flatMap(b => b.lessons);
const items = {};
for (const b of blocks) {
  for (const l of b.lessons) for (const e of l.exercises || []) items[e.id] = { ...e, lecon: l.id };
  for (const e of [...(b.test || []), ...(b.examTest || [])]) items[e.id] = e;
}
for (const f of man.focus || []) for (const e of read(f).exercises || []) items[e.id] = e;

// Progression : les 2 premiers blocs faits (tests passés), la suite à faire.
const T = Date.UTC(2026, 10, 10, 9);
const etat = { v: 1, resetAt: 0, lessons: {}, tests: {}, items: {}, settings: { furigana: true, t: 1 }, stats: { streak: 0, best: 0, t: 1 } };
blocks.slice(0, 2).forEach((b, i) => {
  for (const l of b.lessons) {
    etat.lessons[l.id] = { done: true, best: 0.9, t: T - 9e6 };
    for (const e of l.exercises || []) etat.items[e.id] = { box: 1, due: T - 1000, seen: 1, ok: 1, ko: 0, t: T - 9e6 };
  }
  etat.tests[b.id] = { passed: true, best: 0.9, attempts: 1, t: T - 8e6 };
  if (i === 1 && man.miniExamEvery === 2) etat.tests[`mini-${b.id}`] = { passed: true, best: 0.9, attempts: 1, t: T - 7e6 };
});
const L1 = lessons[0], L2 = lessons[1], LCUR = blocks[2].lessons[0];

const PORT = 8890 + ['grammaire', 'vocabulaire', 'kanji'].indexOf(appli);
const server = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: dir, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const URL0 = `http://localhost:${PORT}/`;
const browser = await chromium.launch();
const echecs = [];
const ok = (cond, msg) => { if (!cond) echecs.push(msg); };
const errs = [];
const joues = [];

async function nouvellePage(width) {
  const ctx = await browser.newContext({ ...devices['Pixel 7'], ...(width ? { viewport: { width, height: 780 } } : {}), serviceWorkers: 'block' });
  await ctx.addInitScript(([k, e]) => {
    if (!sessionStorage.getItem('init')) {
      sessionStorage.setItem('init', '1');
      localStorage.setItem(k, JSON.stringify(e));
      localStorage.setItem('nv-rappels-v1', '{"freq":"jamais"}');
      localStorage.setItem('ng-rappels-v1', '{"freq":"jamais"}');
    }
  }, [KEY, etat]);
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/rappels-n\d\.json|\/nihongo-kanji\/data\//.test(m.location()?.url || '')) errs.push(m.text()); });
  p.on('dialog', d => d.accept());
  await p.goto(URL0);
  await p.waitForSelector('.hero');
  return p;
}
const pause = p => p.waitForTimeout(120);
// Clic qui dit lequel a échoué.
async function clic(p, sel) {
  try { await p.click(sel, { timeout: 5000 }); } catch { throw new Error(`clic impossible : ${sel} (page ${await p.evaluate(() => location.hash)})`); }
  await pause(p);
}
const aller = async (p, h, attendre) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForFunction(x => location.hash === x, h); await p.waitForSelector(attendre); await pause(p); };
const debord = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const stepSel = (type, id) => `.steps [data-act="step"][data-type="${type}"][data-id="${id}"]`;
const stockage = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);

try {
  const p = await nouvellePage();
  ok(await p.evaluate(() => document.querySelector('.top .furi-toggle')?.textContent.includes('漢')), 'le bouton 漢 doit rester le premier .top .furi-toggle (la bulle du vocabulaire s\'en sert)');

  // ---------- 9. Défilement ----------
  const cible = await p.$(stepSel('lesson', LCUR.id));
  await cible.evaluate(e => e.scrollIntoView({ block: 'center' }));
  await pause(p);
  const top1 = await cible.evaluate(e => e.getBoundingClientRect().top);
  ok(await p.evaluate(() => window.scrollY) > 0, 'défilement : la page d\'accueil doit être défilée pour le test');
  await cible.click();
  await p.waitForSelector('.lesson');
  ok(await p.evaluate(() => window.scrollY) === 0, 'défilement : une leçon doit s\'ouvrir en haut');
  await clic(p, 'a.back');
  await p.waitForSelector('.hero');
  const top2 = await p.$eval(stepSel('lesson', LCUR.id), e => e.getBoundingClientRect().top);
  ok(Math.abs(top1 - top2) <= 2, `défilement : retour à l'accueil sur l'étape touchée (avant ${top1}, après ${top2})`);

  // Bloc replié ouvert, leçon dedans, retour par le logo puis par le bouton retour du navigateur.
  await clic(p, `details[data-bloc="${blocks[0].id}"] summary`);
  const c2 = await p.$(stepSel('lesson', L2.id));
  await c2.evaluate(e => e.scrollIntoView({ block: 'center' }));
  await pause(p);
  const t1 = await c2.evaluate(e => e.getBoundingClientRect().top);
  await c2.click();
  await p.waitForSelector('.lesson');
  await clic(p, '.top .logo');
  await p.waitForSelector('.hero');
  ok(await p.$eval(`details[data-bloc="${blocks[0].id}"]`, d => d.open), 'défilement : le bloc déplié doit le rester au retour');
  const t2 = await p.$eval(stepSel('lesson', L2.id), e => e.getBoundingClientRect().top);
  ok(Math.abs(t1 - t2) <= 2, `défilement : retour par le logo sur l'étape touchée (avant ${t1}, après ${t2})`);
  await p.click(stepSel('lesson', L2.id));
  await p.waitForSelector('.lesson');
  await p.goBack();
  await p.waitForSelector('.hero');
  const t3 = await p.$eval(stepSel('lesson', L2.id), e => e.getBoundingClientRect().top);
  ok(Math.abs(t1 - t3) <= 2, `défilement : retour par le bouton retour sur l'étape touchée (avant ${t1}, après ${t3})`);

  // ---------- 7. Leçon suivante ----------
  await aller(p, `#/lecon/${L1.id}`, '.lesson');
  const suiv = await p.$(`.actions [data-act="step"][data-type="lesson"][data-id="${L2.id}"]`);
  ok(suiv && (await suiv.textContent()).includes('Leçon suivante'), 'Leçon suivante : bouton absent sur une leçon déjà faite');
  await p.evaluate(() => window.scrollTo(0, 400));
  await suiv?.click();
  await p.waitForFunction(id => location.hash === `#/lecon/${id}`, L2.id).catch(() => {});
  await pause(p);
  ok(await p.evaluate(() => location.hash) === `#/lecon/${L2.id}` && await p.evaluate(() => window.scrollY) === 0, 'Leçon suivante : doit ouvrir la leçon 2, en haut');
  await aller(p, `#/lecon/${LCUR.id}`, '.lesson');
  ok(!(await p.$('.actions [data-act="step"]')), 'Leçon suivante : pas de bouton sur une leçon pas encore faite');

  // ---------- 3. ⭐ leçons ----------
  await aller(p, `#/lecon/${L2.id}`, '.lesson-head .etoile');
  ok(!(await p.$('.lesson-head .etoile.on')), 'étoile : une leçon n\'est pas étoilée au départ');
  await clic(p, '.lesson-head .etoile');
  ok(await p.$('.lesson-head .etoile.on'), 'étoile : le bouton doit passer à « étoilée »');
  ok((await stockage(p)).etoiles?.[L2.id]?.on === true, 'étoile : enregistrée dans la progression');
  await clic(p, '.top .logo');
  await p.waitForSelector('.hero');
  ok(await p.$('.etoiles-card'), 'étoile : carte « Leçons à revoir » sur l\'accueil');
  ok((await p.textContent(`details[data-bloc="${blocks[0].id}"] summary`)).includes('⭐ 1'), 'étoile : nombre d\'étoiles sur le bloc replié');
  ok(await p.$(`${stepSel('lesson', L2.id)} .etoile-mark`), 'étoile : ⭐ à côté de la leçon sur l\'accueil');
  await clic(p, '.etoiles-card [data-act="drill"]');
  await p.waitForSelector('.exercise, .toast:not([hidden])');
  if (await p.$('.exercise')) ok((await p.textContent('.sess-title')).includes('⭐ Mes leçons étoilées'), 'étoile : titre de la révision des leçons étoilées');
  await aller(p, `#/lecon/${L2.id}`, '.lesson-head .etoile.on');
  await clic(p, '.lesson-head .etoile');
  ok(!(await p.$('.lesson-head .etoile.on')) && (await stockage(p)).etoiles[L2.id].on === false, 'étoile : enlevée (après confirmation), retrait gardé');

  // Lien venu d'une autre appli (Challenger) : #/lecon/<id>/etoiler étoile puis ouvre la leçon.
  await p.evaluate(id => { location.hash = `#/lecon/${id}/etoiler`; }, L1.id);
  await p.waitForFunction(id => location.hash === `#/lecon/${id}`, L1.id);
  await p.waitForSelector('.lesson-head .etoile.on');
  ok((await stockage(p)).etoiles?.[L1.id]?.on === true, 'lien /etoiler : la leçon doit être étoilée');
  await clic(p, '.lesson-head .etoile');

  // Après une erreur : notions étoilables.
  await aller(p, '#/', '.hero');
  await clic(p, '.hero [data-act="review"]');
  await p.waitForSelector('.exercise');
  let id = await p.getAttribute('.exercise', 'data-id');
  let it = items[id];
  if (it.type === 'choice') await clic(p, `[data-act="pick"][data-i="${(it.a + 1) % it.choices.length}"]`);
  else { for (const i of it.tokens.map((_, i) => i).reverse()) await clic(p, `.bank [data-act="place"][data-i="${i}"]`); await clic(p, '[data-act="check"]'); }
  await pause(p);
  const mini = await p.$('.fb .notions .etoile.mini');
  ok(mini, 'étoile : après une erreur, les leçons de la question sont étoilables');
  if (mini) {
    joues.push('étoile depuis une erreur');
    const lid = await mini.getAttribute('data-id');
    await mini.click();
    await pause(p);
    ok((await stockage(p)).etoiles?.[lid]?.on === true && await p.$(`.fb .notions .etoile.on[data-id="${lid}"]`), 'étoile : mise depuis une question ratée');
  }

  // ---------- 2. 📌 Ma liste ----------
  const epingle = await p.$('.fb .star');
  if (epingle) {
    joues.push('📌 après une question');
    ok((await epingle.textContent()).trim() === '📌' && !(await epingle.evaluate(e => e.classList.contains('on'))), '📌 : épingle grisée au départ');
    const w = JSON.parse(await epingle.getAttribute('data-w'));
    if ('star' in it) joues.push('champ star');
    if ('star' in it) ok(it.star && w.jp === it.star.jp && w.fr === it.star.fr.replace(/\*\*|==/g, ''), `📌 : le champ star de l'exercice doit être utilisé (${JSON.stringify(w)})`);
    await epingle.click();
    await pause(p);
    ok(await p.$('.fb .star.on'), '📌 : épingle en couleur après le toucher');
    ok((await p.textContent('#toast')).includes('📌'), '📌 : message « Épinglé »');
  }
  await clic(p, '[data-act="quit"]');
  await p.waitForSelector('.hero');
  await aller(p, '#/liste', 'h1');
  const doublons = await p.$$eval('.lw', lis => lis.filter(li => li.querySelector('.lw-jp ruby') && li.querySelector('.lw-main .kana')).length);
  ok(doublons === 0, `📌 : lecture affichée deux fois dans Ma liste (${doublons} mot(s))`);

  // Sens pris dans les tableaux de mots (phrase à trous dont la réponse est un mot d'une leçon).
  const v2 = await p.evaluate(async () => {
    const { ctx } = await import('./js/contexte.js');
    const { entryOf } = await import('./js/ma-liste.js');
    const plain = s => String(s || '').replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1');
    const mots = new Map();
    for (const l of ctx.C.lessons) for (const w of l.words || []) mots.set(plain(w.jp), w);
    const it = Object.values(ctx.C.items).find(x => !('star' in x) && x.jp?.includes('＿') && mots.has(plain(x.choices?.[x.a])));
    if (!it) return null;
    const e = entryOf(it);
    const w = mots.get(plain(it.choices[it.a]));
    return { id: it.id, ok: e.fr === w.fr.replace(/\*\*|==/g, '') && e.kana === w.kana, e, w: w.fr };
  });
  if (v2) joues.push(`sens du tableau (${v2.id})`);
  if (v2) ok(v2.ok, `📌 : sens du tableau de mots attendu pour ${v2.id} (${JSON.stringify(v2)})`);

  // ---------- 6. Bouton FR ----------
  const avecEx = lessons.find(l => (l.sections || []).some(s => s.ex?.length) || (l.words || []).some(w => w.exFr));
  if (avecEx && etat.lessons[avecEx.id]) {
    joues.push('bouton FR');
    await aller(p, `#/lecon/${avecEx.id}`, '.lesson');
    const sel = '.examples .fr, .wex .fr';
    ok(!(await p.$eval(sel, e => getComputedStyle(e).filter.includes('blur'))), 'FR : traductions visibles au départ');
    await clic(p, '.top .fr-toggle');
    await pause(p);
    ok(await p.$eval(sel, e => getComputedStyle(e).filter.includes('blur')), 'FR : traductions masquées après le bouton');
    ok((await stockage(p)).settings.traduction === false, 'FR : réglage enregistré (synchronisé)');
    await p.click(sel);
    await pause(p);
    ok(!(await p.$eval(sel, e => getComputedStyle(e).filter.includes('blur'))), 'FR : toucher une phrase montre sa traduction');
    await clic(p, '.top .fr-toggle');
    await pause(p);
    ok(!(await p.evaluate(() => document.body.classList.contains('nofr'))), 'FR : le bouton remet les traductions');
  }
  await aller(p, '#/reglages', 'h1');
  ok(await p.$('input[data-act="traduction"]'), 'FR : case dans les réglages');

  // « Abandonner » sur l'accueil retire la carte de la série en cours.
  await aller(p, '#/', '.hero');
  await clic(p, '.hero [data-act="review"]');
  await p.waitForSelector('.exercise');
  await clic(p, '.top .logo');
  await p.waitForSelector('.card.resume');
  await clic(p, '.card.resume [data-act="quit"]');
  ok(!(await p.$('.card.resume')), '« Abandonner » doit retirer la carte « Série en cours »');
  await p.context().close();

  // ---------- Commencer le niveau suivant en avance (ex. le N4 sans finir le N5) ----------
  const niveaux = [...new Set(blocks.map(b => b.level))];
  {
    const p = await nouvellePage();
    if (niveaux.length < 2) ok(!(await p.$('.niveau-card')), 'un seul niveau : pas de bouton « Commencer »');
    else {
      const n2 = niveaux[1];
      const premiere = blocks.find(b => b.level === n2).lessons[0];
      const bouton = id => p.$eval(`.steps [data-type="lesson"][data-id="${id}"]`, b => b.disabled);
      ok(await p.$('.niveau-card'), `bouton « Commencer le ${n2} » affiché`);
      ok(await bouton(premiere.id), `${n2} fermé au départ`);
      await clic(p, `[data-act="ouvrir-niveau"][data-niveau="${n2}"]`);
      await p.waitForSelector('.niveau-ouvert');
      ok(!(await p.$('.niveau-card')), 'carte retirée une fois le niveau ouvert');
      ok(!(await bouton(premiere.id)), `${n2} : première leçon ouverte`);
      ok(!(await bouton(LCUR.id)), 'le niveau d’avant reste ouvert là où il en était');
      ok(await p.getAttribute('.hero [data-act="step"]', 'data-id') === premiere.id, '« Continuer » mène au nouveau niveau');
      const e = await p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
      ok(e.niveaux?.[n2]?.on === true && Object.keys(e.lessons).length === Object.keys(etat.lessons).length, 'choix enregistré, progression intacte');
      const d = await debord(p); ok(d === 0, `débordement de ${d}px : niveau ouvert`);
      // Rappels et tests du nouveau niveau : jamais d'exercice d'une leçon pas faite (N5 sauté).
      const faite = (e, extra = []) => (items[e.id]?.uses?.length ? items[e.id].uses : [items[e.id]?.lecon]).every(u => !u || e.lessons[u]?.done || extra.includes(u));
      const serie = () => p.evaluate(k => JSON.parse(localStorage.getItem(`${k}:seance`)), KEY);
      await aller(p, `#/lecon/${premiere.id}`, '.lesson');
      await clic(p, '[data-act="lesson-ex"]');
      await p.waitForSelector('.exercise');
      let st = await p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
      let ids = (await serie()).queue.map(q => q.id ?? q);
      const horsLecon = ids.filter(id => !premiere.exercises.some(x => x.id === id));
      ok(horsLecon.length > 0 && horsLecon.every(id => faite({ id, lessons: st.lessons })), `leçon ${premiere.id} : rappels seulement des leçons faites (${horsLecon.filter(id => !faite({ id, lessons: st.lessons })).slice(0, 4).join(', ')})`);
      // Toutes les leçons du 1er bloc du niveau faites → test du bloc.
      const b2 = blocks.find(b => b.level === n2);
      await p.evaluate(([k, ids]) => { const s = JSON.parse(localStorage.getItem(k)); for (const id of ids) s.lessons[id] = { done: true, best: 0.9, t: Date.now() }; localStorage.setItem(k, JSON.stringify(s)); localStorage.removeItem(`${k}:seance`); }, [KEY, b2.lessons.map(l => l.id)]);
      await p.reload();
      await p.waitForSelector('.hero');
      await clic(p, `.steps [data-type="test"][data-id="${b2.id}"]`);
      await p.waitForSelector('.exercise');
      st = await p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
      ids = (await serie()).queue.map(q => q.id ?? q);
      const mauvais = ids.filter(id => items[id] && !(b2.test || []).some(x => x.id === id) && !faite({ id, lessons: st.lessons }));
      ok(ids.length > 0 && !mauvais.length, `test du bloc ${b2.id} : aucune question d'une leçon pas faite (${mauvais.slice(0, 4).join(', ')})`);
      await aller(p, '#/', '.hero');
      if (await p.$('.card.resume')) await clic(p, '.card.resume [data-act="quit"]');
      await p.evaluate(([k, ids]) => { const s = JSON.parse(localStorage.getItem(k)); for (const id of ids) delete s.lessons[id]; localStorage.setItem(k, JSON.stringify(s)); }, [KEY, b2.lessons.map(l => l.id)]);
      await p.reload();
      await p.waitForSelector('.niveau-ouvert');
      await clic(p, `[data-act="refermer-niveau"][data-niveau="${n2}"]`);
      await p.waitForSelector('.niveau-card');
      ok(await bouton(premiere.id), 'refermé : de nouveau fermé');
      joues.push(`ouvrir ${n2}`);
    }
    await p.context().close();
  }

  // ---------- Cacher un côté des tableaux de mots (boutons, case touchée, glissement) ----------
  {
    const avecTable = lessons.find(l => etat.lessons[l.id]?.done && (l.words?.length || (l.sections || []).some(s => s.vocab?.length)));
    if (avecTable) {
      const p = await nouvellePage(360);
      await aller(p, `#/lecon/${avecTable.id}`, '.lesson');
      ok(await p.$('.masque-barre [data-mode="tout"][aria-pressed="true"]'), 'tableaux : tout affiché par défaut');
      await clic(p, '.masque-barre [data-mode="fr"]');
      ok(await p.$eval('.lesson', e => e.classList.contains('masque-fr')), 'cacher le sens');
      const cache = () => p.$eval('.masque-ligne .c-fr', e => getComputedStyle(e).color === 'rgba(0, 0, 0, 0)');
      ok(await cache(), 'le sens est invisible');
      await clic(p, '.masque-ligne .c-fr');
      ok(await p.$eval('.masque-ligne', e => e.classList.contains('reveal')) && !(await cache()), 'toucher une case cachée dévoile sa ligne');
      const glisser = dx => p.evaluate(dx => {
        const t = document.querySelector('.masquable');
        const r = t.getBoundingClientRect();
        const x = r.left + r.width / 2, y = r.top + 20;
        const touch = (cx) => new Touch({ identifier: 1, target: t, clientX: cx, clientY: y });
        t.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [touch(x)], changedTouches: [touch(x)] }));
        t.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [touch(x + dx)] }));
      }, dx);
      const rien = () => p.$eval('.lesson', e => !e.classList.contains('masque-jp') && !e.classList.contains('masque-fr'));
      await glisser(120);
      ok(await rien(), 'sens caché, glisser dans l’autre sens : tout réaffiché');
      await glisser(120);
      ok(await p.$eval('.lesson', e => e.classList.contains('masque-jp')), 'glisser vers la droite : japonais caché');
      ok(await p.$('.masque-barre [data-mode="jp"][aria-pressed="true"]'), 'les boutons suivent le glissement');
      await glisser(-120);
      ok(await rien(), 'japonais caché, glisser dans l’autre sens : tout réaffiché');
      await glisser(-120);
      ok(await p.$eval('.lesson', e => e.classList.contains('masque-fr')), 'glisser vers la gauche : sens caché');
      const d = await debord(p); ok(d === 0, `débordement de ${d}px à 360px : tableau caché`);
      await aller(p, '#/', '.hero');
      const autre = lessons.find(l => l !== avecTable && etat.lessons[l.id]?.done && (l.words?.length || (l.sections || []).some(s => s.vocab?.length)));
      if (autre) { await aller(p, `#/lecon/${autre.id}`, '.lesson'); ok(await p.$eval('.lesson', e => !e.className.includes('masque-')), 'autre leçon : tout réaffiché'); }
      joues.push('cacher un côté');
      await p.context().close();
    }
  }

  // ---------- Bouton « menu principal » : seulement dans l'appli Android ----------
  {
    const p = await nouvellePage();
    ok(!(await p.$('.top .accueil-app')), 'sur le web : pas de bouton menu principal');
    await p.context().close();
    const ctx = await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 360, height: 780 }, serviceWorkers: 'block' });
    await ctx.addInitScript(([k, e]) => { window.NihongoAndroid = { setWidgetKanji() {} }; localStorage.setItem(k, JSON.stringify(e)); }, [KEY, etat]);
    const q = await ctx.newPage();
    q.on('pageerror', e => errs.push(e.message));
    await q.goto(URL0);
    await q.waitForSelector('.top .accueil-app');
    ok((await q.getAttribute('.top .accueil-app', 'href')) === '../nihongo-mobile/', 'dans l’appli : bouton vers le menu principal');
    const top = await q.$eval('.top', e => e.scrollWidth - e.clientWidth);
    ok(top <= 0, `barre du haut trop large avec le bouton menu à 360 px (${top}px)`);
    joues.push('bouton menu');
    await ctx.close();
  }

  // ---------- Débordements : 412 px (Pixel 7) et 360 px ----------
  for (const w of [0, 360]) {
    const q = await nouvellePage(w);
    const larg = w || 412;
    const verifier = async quoi => { const d = await debord(q); ok(d === 0, `débordement de ${d}px à ${larg}px : ${quoi}`); const top = await q.$eval('.top', e => e.scrollWidth - e.clientWidth); ok(top <= 0, `barre du haut trop large à ${larg}px (${top}px) : ${quoi}`); };
    await verifier('accueil');
    await q.evaluate(id => { location.hash = `#/lecon/${id}`; }, L1.id); await q.waitForSelector('.lesson'); await verifier('leçon faite');
    await clic(q, '.lesson-head .etoile'); await pause(q); await verifier('leçon étoilée');
    await q.evaluate(() => { location.hash = '#/liste'; }); await q.waitForSelector('h1'); await verifier('Ma liste');
    await q.evaluate(() => { location.hash = '#/reglages'; }); await q.waitForSelector('h1'); await verifier('réglages');
    await q.evaluate(() => { location.hash = '#/'; }); await q.waitForSelector('.hero'); await verifier('accueil avec étoile');
    await clic(q, '.hero [data-act="review"]'); await q.waitForSelector('.exercise');
    id = await q.getAttribute('.exercise', 'data-id'); it = items[id];
    if (it.type === 'choice') await clic(q, `[data-act="pick"][data-i="${(it.a + 1) % it.choices.length}"]`);
    else { for (const i of it.tokens.map((_, i) => i).reverse()) await clic(q, `.bank [data-act="place"][data-i="${i}"]`); await clic(q, '[data-act="check"]'); }
    await pause(q); await verifier('question ratée (notions étoilables)');
    await q.context().close();
  }
} catch (e) {
  echecs.push(`SCÉNARIO : ${e.message.split('\n')[0]}`);
}
await browser.close();
server.kill();
if (errs.length) echecs.push(`erreurs JS : ${errs.join(' | ')}`);
console.log(`${appli} (joué : ${joues.join(', ')}) : ${echecs.length ? `✗ ${echecs.length} problème(s)\n  - ${echecs.join('\n  - ')}` : '✓ tout est bon'}`);
process.exit(echecs.length ? 1 : 0);
