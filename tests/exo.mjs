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
    { type: 'trous', cible: `G:${ETOILEE}`, style: '文法形式', consigne: 'Ici, c’est interdit.', jp: '**森**の中で、たばこを①【吸う】。ここは②です。', fr: 'Dans la forêt, on ne fume pas. Ici, c’est non-fumeur.', trous: [{ reponses: ['すってはいけません', '{吸|す}ってはいけません'], script: 'kana' }, { reponses: ['きんえん', '{禁煙|きんえん}'], script: 'kana' }, { indication: '読み：森', reponses: ['もり'], script: 'kana' }], explication: '① interdiction : てはいけません ; ② 禁煙 ; ③ 森 = もり.' },
    { type: 'ordre', cible: `G:${A_ETOILER}`, style: '文の組み立て', consigne: 'Remets dans l’ordre.', fr: 'Je suis étudiant.', morceaux: ['{私|わたし}', 'は', '{学生|がくせい}', 'です'], explication: 'A は B です.' },
  ];
  const out = [{ type: 'choix', consigne: 'invalide', choix: ['a', 'a', 'b'], bonne: 9 }, { type: 'inconnu' },
    { type: 'saisie', cible: `G:${ETOILEE}`, consigne: 'Mets 住む à la forme ている.', jp: 'ここに＿。', reponses: ['すんでいます'], script: 'kana', explication: 'forme nommée : à jeter' }];
  for (let i = 0; out.length < n + 3; i++) out.push({ ...qs[i % qs.length], explication: `${qs[i % qs.length].explication} (${i})` });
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
  } else if (q.type === 'trous') {
    for (const [i, t] of q.trous.entries()) await p.fill(`#trou-${i}`, faux && i === 1 ? 'ちがう' : t.reponses[0].replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1'));
    await clic(p, '[data-act="valider-saisie"]');
  } else {
    const n = q.morceaux.length;
    for (const i of Array.from({ length: n }, (_, k) => (faux ? n - 1 - k : k))) await clic(p, `.bank [data-act="placer"][data-i="${i}"]`);
    await clic(p, '[data-act="valider-ordre"]');
  }
  return { id, q };
}

// Question à trous qui vient d'être répondue : correction trou par trou, réponses écrites dans la phrase.
async function verifTrous(p, faux) {
  const fb = await p.textContent('.fb');
  ok(faux ? fb.includes('Raté') && (await p.$$('.attendus li.ko')).length === 1 : fb.includes('Correct'), `trous : correction trou par trou (${fb.slice(0, 40)})`);
  ok((await p.$$('.trou-marque.filled')).length === 2, 'trous : la phrase montre les réponses à la place de ① ②');
  await debord(p, 'question à trous', 412);
  if (process.env.CAPTURES) await p.screenshot({ path: join(process.env.CAPTURES, `trous-${faux ? 'faux' : 'juste'}.png`), fullPage: true });
  return true;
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
  ok(/AU MOINS 3 de type « trous »/.test(msg), 'au moins 3 questions à trous demandées');
  ok(/Autres leçons déjà faites \(tirées au hasard/.test(msg), 'les autres leçons faites (pas seulement les épinglées) sont envoyées');
  ok(envoye.systemInstruction.parts[0].text.includes('La consigne ne nomme JAMAIS la forme'), 'consignes de l’IA : forme à choisir soi-même');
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
  let trousVu = false;
  for (; k < 6; k++) {
    const r = await repondre(p, k % 3 === 1);
    premieres.push(r);
    await debord(p, `question ${r.q.type}`, 412);
    if (r.q.type === 'trous') trousVu = await verifTrous(p, k % 3 === 1);
    await clic(p, '[data-act="suivant"]');
  }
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
    const faux = (k++) % 3 === 1;
    const { id, q: qq } = await repondre(p, faux);
    vus.add(id);
    if (qq.type === 'trous' && !trousVu) trousVu = await verifTrous(p, faux);
    await clic(p, '[data-act="suivant"]');
  }
  ok(trousVu, 'une question à trous a été posée et corrigée');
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

  // ---------- 3 bis. Je choisis mes leçons (pour cette séance seulement) ----------
  trace = 'choisir';
  await clic(p, '.hero a[href="#/choisir"]');
  await p.waitForSelector('.choisir-liste', { state: 'attached' });
  await debord(p, 'je choisis mes leçons', 412);
  ok(await p.$eval('[data-act="demarrer-choix"]', b => b.disabled), 'rien de coché : bouton inactif');
  const ouvrir = await p.$$('details.choisir summary');
  for (const o of ouvrir) await o.click();
  const kanjiId = await p.$eval('details.choisir:nth-of-type(3) input[data-act="cocher"]', i => i.dataset.id).catch(() => null);
  await p.check(`input[data-id="G:${A_ETOILER}"]`);
  if (kanjiId) await p.check(`input[data-id="${kanjiId}"]`);
  ok((await p.textContent('[data-act="demarrer-choix"]')).includes(kanjiId ? '2 leçons' : '1 leçon'), 'compteur des leçons cochées');
  ok((await p.$$('details.choisir[open]')).length === ouvrir.length, 'cocher ne referme pas les listes');
  if (process.env.CAPTURES) await p.screenshot({ path: join(process.env.CAPTURES, 'choisir.png') });
  await clic(p, '[data-act="demarrer-choix"]');
  await p.waitForSelector('.exo-q, .attente', { timeout: 15000 });
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('nx-state-v1:seance'))?.gen === 'faite', null, { timeout: 15000 });
  s = await seanceStockee(p);
  const mc = appels.corps.at(-1).corps.contents[0].parts[0].text;
  ok(s.choisies.includes(`G:${A_ETOILER}`) && (!kanjiId || s.choisies.includes(kanjiId)), 'séance : leçons choisies gardées dans la séance');
  ok(mc.includes('Leçons choisies par lui') && mc.includes(`G:${A_ETOILER}`) && (!kanjiId || mc.includes(kanjiId)), 'leçons choisies envoyées à l’IA');
  ok(s.quotas.choisies > s.quotas.grammaire + s.quotas.epingle + s.quotas.niveau, 'leçons choisies : la plus grosse part de la séance');
  await clic(p, '[data-act="abandonner"]');
  await p.waitForSelector('.hero');
  await clic(p, '.hero a[href="#/choisir"]');
  await p.waitForSelector('.choisir-liste', { state: 'attached' });
  ok(!(await p.$('input[data-act="cocher"]:checked')), 'le choix ne vaut que pour une séance : plus rien de coché');
  await clic(p, '.back');
  await p.waitForSelector('.hero');
  await clic(p, '.hero [data-act="demarrer"]');
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('nx-state-v1:seance'))?.gen === 'faite', null, { timeout: 15000 });
  ok(!appels.corps.at(-1).corps.contents[0].parts[0].text.includes('Leçons choisies'), 'séance normale ensuite : plus de leçons choisies');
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

  // ---------- 4 bis. Claude (fausse API Anthropic) : clé testée sans dépense, séance, coût affiché ----------
  trace = 'claude';
  const claude = { modeles: 0, messages: [] };
  await p.context().route('https://api.anthropic.com/**', async route => {
    const req = route.request();
    const h = req.headers();
    if (h['x-api-key'] !== 'sk-ant-test') return route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }) });
    if (req.method() === 'GET') { claude.modeles++; return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: [{ id: 'claude-sonnet-5-5' }, { id: 'claude-haiku-5-5' }, { id: 'claude-opus-5-5' }] }) }); }
    const corps = JSON.parse(req.postData());
    claude.messages.push({ h, corps });
    const n = +(corps.messages[0].content.match(/Questions à écrire : (\d+)/) || [])[1] || 20;
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify({
      id: 'msg_test', type: 'message', role: 'assistant', model: corps.model, stop_reason: 'end_turn',
      content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify(questionsPour(n)) }],
      usage: { input_tokens: 5000, output_tokens: 7000 },
    }) });
  });
  await p.goto(`${URL0}#/reglages`);
  await p.waitForSelector('#cle-claude');
  await p.fill('#cle-claude', 'sk-ant-faux');
  await clic(p, '[data-act="cle-claude"]');
  await p.waitForFunction(() => document.getElementById('claude-msg')?.textContent.includes('✗'));
  await p.fill('#cle-claude', 'sk-ant-test');
  await clic(p, '[data-act="cle-claude"]');
  await p.waitForFunction(() => document.getElementById('claude-msg')?.textContent.includes('✓'));
  let iaC = await p.evaluate(() => JSON.parse(localStorage.getItem('nx-ia')));
  ok(iaC.fournisseur === 'claude' && iaC.cleClaude === 'sk-ant-test' && iaC.cle === 'AIza-test', 'clé Claude enregistrée, Claude choisi, clé Gemini gardée');
  ok(claude.modeles >= 1 && claude.messages.length === 0, 'clé Claude testée sans dépenser (liste des modèles)');
  ok(!JSON.stringify(await etatExo(p)).includes('sk-ant'), 'la clé Claude n’est jamais dans la progression (synchronisée)');
  await debord(p, 'réglages avec Claude', 412);
  await p.goto(URL0);
  await p.waitForSelector('.hero');
  ok((await p.textContent('.credit')).includes('indique ton crédit'), 'accueil : invite à indiquer le crédit acheté');
  await p.goto(`${URL0}#/reglages`);
  await p.waitForSelector('#credit-achat');
  await p.fill('#credit-achat', '5');
  await clic(p, '[data-act="credit-achat"]');
  ok((await p.textContent('#app')).includes('Il reste ≈ 5,00 $'), 'crédit de 5 $ enregistré');
  await p.goto(URL0);
  await p.waitForSelector('.hero');
  await clic(p, '.hero [data-act="demarrer"]');
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('nx-state-v1:seance'))?.gen === 'faite', null, { timeout: 15000 });
  ok(claude.messages.length === 1, 'séance : un appel à Claude');
  const { h: hc, corps: cc } = claude.messages[0];
  ok(hc['anthropic-version'] && hc['anthropic-dangerous-direct-browser-access'] === 'true', 'en-têtes Claude (version, appel depuis le navigateur)');
  ok(cc.model === 'claude-sonnet-5-5' && cc.output_config?.effort === 'low' && cc.output_config?.format?.type === 'json_schema', 'Sonnet 5.5, effort bas, JSON imposé');
  ok(cc.output_config.format.schema.additionalProperties === false && !('temperature' in cc), 'schéma fermé, pas de temperature');
  ok(typeof cc.system === 'string' && cc.system.includes('Challenger'), 'consignes fixes envoyées en « system »');
  s = await seanceStockee(p);
  ok(Object.keys(s.questions).length >= 20, `questions de Claude reçues (${Object.keys(s.questions).length})`);
  await clic(p, '[data-act="abandonner"]');
  await p.waitForSelector('.hero');
  ok(/Claude Sonnet 5\.5 · aujourd’hui : \d+ appels? · 0,08 \$/.test(await p.textContent('.ia-etat')), `accueil : coût affiché (${await p.textContent('.ia-etat')})`);
  ok((await p.textContent('.credit')).includes('il reste ≈ 4,92 $'), `accueil : crédit restant (${await p.textContent('.credit')})`);
  const cr = (await etatExo(p)).credit;
  ok(cr && Object.values(cr.achats)[0].montant === 5 && Object.values(cr.depenses)[0].appels === 1, 'crédit dans la progression (synchronisé entre appareils)');
  await p.goto(`${URL0}#/reglages`);
  await p.waitForSelector('#credit-solde');
  await p.fill('#credit-solde', '4,5');
  await clic(p, '[data-act="credit-solde"]');
  ok((await p.textContent('#app')).includes('Il reste ≈ 4,50 $'), 'solde corrigé avec celui de la Console');
  await debord(p, 'réglages avec crédit', 412);
  await p.goto(`${URL0}#/reglages`);
  await p.waitForSelector('#cle-claude');
  await p.check('input[data-act="fournisseur"][value="gemini"]');
  await pause(p);
  iaC = await p.evaluate(() => JSON.parse(localStorage.getItem('nx-ia')));
  ok(iaC.fournisseur === 'gemini' && iaC.cleClaude === 'sk-ant-test', 'retour à Gemini en un clic, clé Claude gardée');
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
  await q.goto(`${URL0}#/choisir`);
  await q.waitForSelector('.choisir-liste', { state: 'attached' });
  for (const o of await q.$$('details.choisir summary')) await o.click();
  await debord(q, 'je choisis mes leçons', 360);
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
