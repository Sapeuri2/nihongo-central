// Test navigateur du Challenger (format téléphone). Monte les 4 applis côte à côte (comme sur sapeuri2.github.io),
// remplace Gemini par une fausse IA (aucune vraie clé, aucun appel réel) et joue :
// clé + choix du modèle, séance (choix, saisie, ordre), interruption et reprise sans nouvel appel, bilan (seulement
// les erreurs envoyées), étoile posée dans l'appli de grammaire, deuxième séance (reprises d'abord), quota épuisé →
// séance sans IA, bilan sans IA, débordements à 412 et 360 px, erreurs JS.
//   node tests/exo.mjs            (dépôts des applis de cours : $DEPOTS/nihongo-<appli>, par défaut à côté)
import { createRequire } from 'node:module';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COURS } from '../tools/proteges.mjs';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const CENTRAL = fileURLToPath(new URL('../', import.meta.url));
const DEPOTS = process.env.DEPOTS || join(CENTRAL, '..');

// ---------- Les 4 applis montées côte à côte ----------
const racine = mkdtempSync(join(tmpdir(), 'exo-'));
for (const a of COURS) {
  const d = join(racine, `nihongo-${a}`);
  cpSync(join(DEPOTS, `nihongo-${a}`), d, { recursive: true, filter: s => !s.includes('/.git') });
  cpSync(join(CENTRAL, 'noyau'), d, { recursive: true });
  cpSync(join(CENTRAL, 'applis', a), d, { recursive: true });
}
const exo = join(racine, 'nihongo-exo');
mkdirSync(exo);
const { exclure } = JSON.parse(readFileSync(join(CENTRAL, 'applis/exo/deploiement.json'), 'utf8'));
cpSync(join(CENTRAL, 'noyau'), exo, { recursive: true });
for (const f of exclure) rmSync(join(exo, f), { force: true });
cpSync(join(CENTRAL, 'applis/exo'), exo, { recursive: true });
rmSync(join(exo, 'deploiement.json'));

// Progression de départ dans les applis de cours (blocs faits, une leçon étoilée), et Ma liste.
const read = (a, p) => JSON.parse(readFileSync(join(racine, `nihongo-${a}`, p), 'utf8'));
const progs = {};
const T = Date.UTC(2026, 10, 1);
for (const [a, cle, nbBlocs] of [['grammaire', 'ng-state-v1', 2], ['vocabulaire', 'nv-state-v1', 1], ['kanji', 'nk-state-v1', 7]]) {
  const man = read(a, 'data/manifest.json');
  const p = { v: 1, resetAt: 0, lessons: {}, tests: {}, items: {}, settings: { furigana: true, t: 1 }, stats: { streak: 0, best: 0, t: 1 } };
  for (const f of man.blocks.slice(0, nbBlocs)) {
    const b = read(a, f);
    for (const l of b.lessons) {
      p.lessons[l.id] = { done: true, best: 0.9, t: T };
      for (const e of (l.exercises || []).slice(0, 3)) p.items[e.id] = { box: 0, due: T, seen: 2, ok: 0, ko: 2, t: T };
    }
    p.tests[b.id] = { passed: true, best: 0.9, attempts: 1, t: T };
  }
  progs[cle] = p;
}
const leconsG = read('grammaire', 'data/n5/bloc01.json').lessons;
const ETOILEE = leconsG[2].id; // leçon étoilée dans la grammaire
progs['ng-state-v1'].etoiles = { [ETOILEE]: { on: true, t: T } };
const A_ETOILER = leconsG[3].id; // leçon que le bilan proposera d'étoiler
const liste = { v: 1, items: { 日本: { id: '日本', jp: '{日本|にほん}', kana: 'にほん', fr: 'Japon', app: ['kanji'], src: 't', at: T, log: [[T, 0]] } }, supprimes: {} };

// ---------- Fausse IA (Gemini) ----------
const appels = { liste: 0, seance: 0, bilan: 0, corps: [] };
let mode = 'normal'; // 'normal' | 'quota'
function questionsPour(n) {
  const qs = [
    { type: 'choix', cible: `G:${ETOILEE}`, style: '文法形式', consigne: 'Complète la phrase.', jp: '{雨|あめ}が＿。', fr: 'Il pleut.', choix: ['ふります', 'あります', 'います', 'します'], bonne: 0, explication: '雨が降る : il pleut.', intention: 'verbe de la pluie' },
    { type: 'saisie', cible: 'mot:日本', style: '読み', consigne: 'Écris la lecture en hiragana.', jp: '**日本**', reponses: ['にほん', 'にっぽん'], script: 'kana', explication: '日本 se lit にほん.' },
    { type: 'saisie', cible: `G:${A_ETOILER}`, style: 'traduction', consigne: 'Traduis : « Je vais au Japon. »', reponses: ['{日本|にほん}に{行|い}きます'], script: 'libre', explication: 'に marque la destination.' },
    { type: 'ordre', cible: `G:${A_ETOILER}`, style: '文の組み立て', consigne: 'Remets dans l’ordre.', fr: 'Je suis étudiant.', morceaux: ['{私|わたし}', 'は', '{学生|がくせい}', 'です'], explication: 'A は B です.' },
  ];
  const out = [{ type: 'choix', consigne: 'invalide', choix: ['a', 'a', 'b'], bonne: 9 }, { type: 'inconnu' }];
  for (let i = 0; out.length < n + 2; i++) out.push({ ...qs[i % qs.length], explication: `${qs[i % qs.length].explication} (${i})` });
  return { strategie: 'On insiste sur ta leçon étoilée et sur la lecture des mots épinglés.', questions: out };
}
async function routeIA(route) {
  const req = route.request();
  if (req.headers()['x-goog-api-key'] !== 'AIza-test') return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: { message: 'API key not valid. Please pass a valid API key.' } }) });
  const url = new URL(req.url());
  if (req.method() === 'GET' && url.pathname.endsWith('/models')) {
    appels.liste++;
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ models: [
      { name: 'models/gemini-9-flash-lite', displayName: 'Gemini 9 Flash-Lite', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemini-9-flash', displayName: 'Gemini 9 Flash', supportedGenerationMethods: ['generateContent', 'countTokens'] },
      { name: 'models/gemini-9-flash-tts', displayName: 'TTS', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/text-embedding-9', displayName: 'Embedding', supportedGenerationMethods: ['embedContent'] },
    ] }) });
  }
  const corps = JSON.parse(req.postData());
  appels.corps.push({ url: url.pathname, corps });
  if (mode === 'quota') return route.fulfill({ status: 429, contentType: 'application/json', body: JSON.stringify({ error: { code: 429, message: 'Resource exhausted', status: 'RESOURCE_EXHAUSTED' } }) });
  const systeme = corps.systemInstruction.parts[0].text;
  const message = corps.contents[0].parts[0].text;
  let rep;
  if (systeme.includes('La séance est finie')) {
    appels.bilan++;
    const ids = [...message.matchAll(/^- (x[0-9a-z]+) /gm)].map(m => m[1]);
    const aVerifier = message.split('Réponses tapées à vérifier :')[1] || '';
    rep = {
      verdicts: [...aVerifier.matchAll(/^- (x[0-9a-z]+) /gm)].map(m => ({ id: m[1], ok: false })),
      erreurs: ids.map(id => ({ id, pourquoi: `Cause précise (${id}).`, retenir: 'Astuce pour retenir.' })),
      consignes: ['Revois la particule に.', 'Relis les lectures du N5.'],
      etoiles: [`G:${A_ETOILER}`, 'G:inexistante'],
      carnet: 'Confond encore に et で. Lectures des kanji du N5 en progrès.',
    };
  } else {
    appels.seance++;
    await new Promise(r => setTimeout(r, 1200)); // l'IA met un peu de temps : on commence par les reprises
    rep = questionsPour(+(message.match(/Questions à écrire : (\d+)/) || [])[1] || 22);
  }
  return route.fulfill({ contentType: 'application/json', body: JSON.stringify({
    candidates: [{ content: { parts: [{ text: 'réflexion', thought: true }, { text: JSON.stringify(rep) }] }, finishReason: 'STOP' }],
    usageMetadata: { promptTokenCount: 1000, candidatesTokenCount: 2000, totalTokenCount: 3000 },
  }) });
}

// ---------- Navigateur ----------
const PORT = 8920;
const server = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: racine, stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const URL0 = `http://localhost:${PORT}/nihongo-exo/`;
const browser = await chromium.launch();
const echecs = [];
const errs = [];
const ok = (c, m) => { if (!c) echecs.push(m); };

async function contexte(width) {
  const ctx = await browser.newContext({ ...devices['Pixel 7'], ...(width ? { viewport: { width, height: 780 } } : {}), serviceWorkers: 'block' });
  await ctx.addInitScript(([progs, liste]) => {
    if (sessionStorage.getItem('init')) return;
    sessionStorage.setItem('init', '1');
    if (!localStorage.getItem('nihongo-ma-liste-v1')) {
      for (const [k, v] of Object.entries(progs)) localStorage.setItem(k, JSON.stringify(v));
      localStorage.setItem('nihongo-ma-liste-v1', JSON.stringify(liste));
    }
  }, [progs, liste]);
  await ctx.route('https://generativelanguage.googleapis.com/**', routeIA);
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  p.on('dialog', d => d.accept());
  return p;
}
const pause = (p, ms = 150) => p.waitForTimeout(ms);
async function clic(p, sel) {
  try { await p.click(sel, { timeout: 8000 }); } catch { throw new Error(`clic impossible : ${sel} (page ${await p.evaluate(() => location.hash)})`); }
  await pause(p);
}
const debord = async (p, quoi, larg) => { const d = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); ok(d <= 0, `débordement de ${d}px à ${larg}px : ${quoi}`); };
const seanceStockee = p => p.evaluate(() => JSON.parse(localStorage.getItem('nx-state-v1:seance')));
const etatExo = p => p.evaluate(() => JSON.parse(localStorage.getItem('nx-state-v1') || '{}'));

// Répond à la question affichée : juste, faux, ou (saisie libre) une autre formulation.
async function repondre(p, faux) {
  await p.waitForSelector('.exo-q');
  const id = await p.getAttribute('.exo-q', 'data-id');
  const q = (await seanceStockee(p)).questions[id];
  if (q.type === 'choix') await clic(p, `[data-act="choix"][data-i="${faux ? (q.bonne + 1) % q.choix.length : q.bonne}"]`);
  else if (q.type === 'saisie') {
    const juste = q.reponses[0].replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1');
    await p.fill('#saisie', faux ? (q.script === 'libre' ? '日本へ行きます' : 'ちがう') : juste);
    await clic(p, '[data-act="valider-saisie"]');
  } else {
    const n = q.morceaux.length;
    for (const i of Array.from({ length: n }, (_, k) => (faux ? n - 1 - k : k))) await clic(p, `.bank [data-act="placer"][data-i="${i}"]`);
    await clic(p, '[data-act="valider-ordre"]');
  }
  return { id, q };
}

let trace = '';
try {
  // ---------- 1. Clé et modèle ----------
  const p = await contexte();
  await p.goto(URL0);
  await p.waitForSelector('.hero');
  ok((await p.textContent('.ia-etat')).includes('Pas encore de clé'), 'accueil : invite à ajouter une clé');
  await debord(p, 'accueil sans clé', 412);
  await p.goto(`${URL0}#/reglages`);
  await p.waitForSelector('#cle-ia');
  await p.fill('#cle-ia', 'AIza-mauvaise');
  await clic(p, '[data-act="cle-ia"]');
  await p.waitForFunction(() => document.getElementById('ia-msg')?.textContent.includes('✗'));
  ok(!(await p.evaluate(() => JSON.parse(localStorage.getItem('nx-ia') || '{}').cle)), 'clé refusée : pas enregistrée');
  await p.fill('#cle-ia', 'AIza-test');
  await clic(p, '[data-act="cle-ia"]');
  await p.waitForFunction(() => document.getElementById('ia-msg')?.textContent.includes('✓'));
  const ia = await p.evaluate(() => JSON.parse(localStorage.getItem('nx-ia')));
  ok(ia.cle === 'AIza-test' && ia.modele === 'models/gemini-9-flash', `modèle choisi : Flash (pas Lite, pas TTS) — obtenu ${ia.modele}`);
  ok(!JSON.stringify(await etatExo(p)).includes('AIza'), 'la clé ne doit jamais être dans la progression (synchronisée)');
  await debord(p, 'réglages', 412);

  // ---------- 2. Séance avec l'IA ----------
  trace = 'séance 1';
  await p.goto(URL0);
  await p.waitForSelector('.hero');
  await clic(p, '.hero [data-act="demarrer"]');
  await p.waitForSelector('.attente, .exo-q');
  await p.waitForSelector('.exo-q', { timeout: 15000 });
  ok(appels.seance === 1, 'une séance = un appel pour écrire les questions');
  const envoye = appels.corps[0].corps;
  const msg = envoye.contents[0].parts[0].text;
  ok(envoye.generationConfig.responseMimeType === 'application/json' && envoye.generationConfig.responseJsonSchema, 'réponse JSON demandée avec schéma');
  ok(msg.includes(`G:${ETOILEE}`) && msg.includes('mot:日本'), 'cibles : la leçon étoilée et le mot de Ma liste sont envoyés');
  if (process.env.VOIR) console.log(msg);
  const partG = msg.split('Cibles grammaire (')[1]?.split('Cibles épinglées')[0] || '';
  ok(partG.includes(`G:${ETOILEE}`) && partG.includes('⭐') && /\d+ sur la GRAMMAIRE/.test(msg), 'grammaire : part fixe demandée, leçon étoilée en tête des cibles de grammaire');
  ok(msg.length < 9000, `message de séance compact (${msg.length} caractères)`);
  ok(msg.includes('Langue des consignes : français'), 'première séance (réussite inconnue) : consignes en français');
  ok(envoye.systemInstruction.parts[0].text.includes('Reconnaître un kanji n\'est pas savoir le lire'), 'consignes de l’IA : sens et lecture distingués');
  ok((await p.textContent('.strategie')).includes('leçon étoilée'), 'stratégie de l’IA affichée');
  let s = await seanceStockee(p);
  ok(Object.keys(s.questions).length === s.quotas.grammaire + s.quotas.epingle + s.quotas.niveau + s.quotas.nouveau, 'les questions invalides de l’IA sont jetées');
  const premieres = [];
  let k = 0;
  const vus = new Set();
  // 6 réponses, puis interruption (rechargement) et reprise.
  for (; k < 6; k++) { const r = await repondre(p, k % 3 === 1); premieres.push(r); await debord(p, `question ${r.q.type}`, 412); await clic(p, '[data-act="suivant"]'); }
  await p.reload();
  await p.goto(URL0);
  await p.waitForSelector('.card.resume');
  await clic(p, '[data-act="reprendre"]');
  await p.waitForSelector('.exo-q');
  s = await seanceStockee(p);
  ok(s.idx === 6 && appels.seance === 1, `reprise après interruption au même endroit, sans nouvel appel (idx ${s.idx}, appels ${appels.seance})`);
  // Suite jusqu'au bilan.
  for (let n = 0; n < 80; n++) {
    if (!(await p.$('.exo-q'))) break;
    const { id } = await repondre(p, (k++) % 3 === 1);
    vus.add(id);
    await clic(p, '[data-act="suivant"]');
  }
  await p.waitForFunction(() => location.hash.startsWith('#/bilan/'), null, { timeout: 15000 });
  await p.waitForSelector('.big-score');
  ok(appels.bilan === 1, 'un appel pour le bilan');
  const mb = appels.corps.at(-1).corps.contents[0].parts[0].text;
  const s1 = (await etatExo(p));
  const b1 = Object.values(s1.bilans || {})[0];
  const nbErreurs = [...mb.matchAll(/^- x/gm)].length;
  ok(b1 && nbErreurs === b1.erreurs.length, `bilan : seules les erreurs sont envoyées (${nbErreurs} lignes, ${b1?.erreurs.length} erreurs)`);
  ok(b1.erreurs.every(e => e.pourquoi.startsWith('Cause précise')), 'bilan : chaque erreur a son explication');
  ok(await p.$('.bilan-erreur .retenir'), 'bilan : « retenir » affiché');
  ok((await p.$$('.card li')).length >= 2, 'bilan : consignes affichées');
  ok(s1.carnet?.texte?.includes('Confond'), 'carnet mis à jour par le bilan');
  ok(Object.keys(s1.banque || {}).length >= 10, 'banque : questions de l’IA gardées pour revenir');
  await debord(p, 'bilan', 412);
  const lien = await p.$(`a[href*="#/lecon/${A_ETOILER}/etoiler"]`);
  ok(lien && !(await p.$('a[href*="inexistante"]')), 'bilan : propose d’étoiler la leçon (et ignore une cible inconnue)');
  if (lien) {
    await lien.click();
    await p.waitForURL(u => u.pathname.includes('/nihongo-grammaire/'));
    await p.waitForSelector('.lesson-head .etoile.on');
    const g = await p.evaluate(() => JSON.parse(localStorage.getItem('ng-state-v1')));
    ok(g.etoiles?.[A_ETOILER]?.on === true && g.lessons?.[ETOILEE]?.done, 'étoile posée dans l’appli de grammaire, progression intacte');
  }

  // ---------- 3. Deuxième séance : les reprises d'abord, pendant que l'IA écrit ----------
  trace = 'séance 2';
  await p.goto(URL0);
  await p.waitForSelector('.hero');
  ok((await p.textContent('.exo-cibles')).includes('⭐ 2'), 'accueil : 2 leçons étoilées comptées');
  ok(await p.$('.carnet'), 'accueil : carnet affiché');
  await clic(p, '.hero [data-act="demarrer"]');
  await p.waitForSelector('.exo-q', { timeout: 15000 });
  s = await seanceStockee(p);
  ok(s.gen === 'attente' && s.file.length > 0 && s1.banque[s.file[0].id], 'séance 2 : commence tout de suite par les questions à revoir');
  ok(await p.$('.bandeau'), 'séance 2 : bandeau « l’IA écrit tes questions »');
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('nx-state-v1:seance'))?.gen === 'faite', null, { timeout: 15000 });
  ok(appels.seance === 2, 'séance 2 : un seul nouvel appel');
  await clic(p, '[data-act="abandonner"]');
  await p.waitForSelector('.hero');

  // ---------- 4. Quota épuisé : séance sans IA, bilan sans IA ----------
  trace = 'quota';
  mode = 'quota';
  await clic(p, '.hero [data-act="demarrer"]');
  await p.waitForSelector('.bandeau.erreur', { timeout: 15000 });
  ok((await p.textContent('.bandeau.erreur')).includes('Quota'), 'quota : message clair');
  await clic(p, '.bandeau.erreur [data-act="sans-ia"]');
  await p.waitForSelector('.exo-q');
  s = await seanceStockee(p);
  ok(s.mode === 'cours' && Object.values(s.questions).some(q => q.source === 'cours'), 'sans IA : exercices des applis');
  for (let n = 0; n < 90; n++) {
    if (!(await p.$('.exo-q'))) break;
    await repondre(p, n % 4 === 1);
    await clic(p, '[data-act="suivant"]');
  }
  await p.waitForSelector('[data-act="bilan-sans-ia"]', { timeout: 15000 });
  ok((await p.textContent('#app')).includes('Quota'), 'bilan : quota épuisé, message clair');
  await clic(p, '[data-act="bilan-sans-ia"]');
  await p.waitForFunction(() => location.hash.startsWith('#/bilan/'), null, { timeout: 15000 });
  await p.waitForSelector('.big-score');
  mode = 'normal';
  await p.context().close();

  // ---------- 5. Sans clé, à 360 px ----------
  trace = 'sans clé 360';
  const q = await contexte(360);
  await q.goto(URL0);
  await q.waitForSelector('.hero');
  await debord(q, 'accueil', 360);
  await clic(q, '.hero [data-act="demarrer-sans-ia"]');
  await q.waitForSelector('.exo-q');
  for (let n = 0; n < 4; n++) { await repondre(q, n === 1); await debord(q, 'question', 360); await clic(q, '[data-act="suivant"]'); }
  await q.goto(`${URL0}#/reglages`);
  await q.waitForSelector('#cle-ia');
  await debord(q, 'réglages', 360);
  const top = await q.$eval('.top', e => e.scrollWidth - e.clientWidth);
  ok(top <= 0, `barre du haut trop large à 360 px (${top})`);
  await q.context().close();
} catch (e) {
  echecs.push(`SCÉNARIO (${trace}) : ${e.message.split('\n')[0]}`);
}
await browser.close();
server.kill();
rmSync(racine, { recursive: true, force: true });
if (errs.length) echecs.push(`erreurs JS : ${[...new Set(errs)].join(' | ')}`);
console.log(`exo (appels IA simulés : ${appels.seance} séances, ${appels.bilan} bilans, ${appels.liste} listes de modèles) : ${echecs.length ? `✗ ${echecs.length} problème(s)\n  - ${echecs.join('\n  - ')}` : '✓ tout est bon'}`);
process.exit(echecs.length ? 1 : 0);
