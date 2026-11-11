// Déploie le noyau (noyau/) et le code propre à chaque appli (applis/<appli>/) dans les dépôts des applis.
//
//   node tools/deployer.mjs                      essai : copie, contrôles, tests complets, rien n'est poussé
//   node tools/deployer.mjs --rapide             idem, tests courts (ETAPES=10)
//   node tools/deployer.mjs --pousser --message "Moteur : …"
//                                                tout vert dans TOUTES les applis → commit + push sur main
// Options : --applis grammaire,kanji (par défaut les trois ; le noyau doit rester le même partout, donc
//           à n'utiliser que pour du code propre à une appli), --sans-tests (interdit avec --pousser).
// Dépôts des applis : $DEPOTS/nihongo-<appli> (par défaut le dossier parent de nihongo-central).
//
// Garde-fous :
// - le dépôt central doit être commité (la version déployée = son commit) ;
// - chaque dépôt d'appli doit être propre et sur main, mis à jour depuis GitHub ;
// - un fichier de code modifié dans un dépôt d'appli depuis le dernier déploiement arrête tout ;
// - le contenu (data/, PROGRAMME.md, outils de contenu…) n'est jamais écrit ni supprimé ;
// - les clés de stockage, la liste du cache hors ligne et les imports sont contrôlés ;
// - tests du noyau (tests/), puis verifier.mjs et test-parcours.mjs dans chaque appli ;
// - on ne pousse que si tout est vert partout.
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, copyFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APPLIS, CLES_APPLI, INTOUCHABLES, lireCle } from './proteges.mjs';

const CENTRAL = fileURLToPath(new URL('../', import.meta.url));
const DEPOTS = process.env.DEPOTS || join(CENTRAL, '..');
const VERSION_FILE = 'moteur-version.json';

const args = process.argv.slice(2);
const opt = n => args.includes(`--${n}`);
const val = n => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : null; };
const POUSSER = opt('pousser');
const RAPIDE = opt('rapide');
const SANS_TESTS = opt('sans-tests');
const MESSAGE = val('message');
const CIBLES = (val('applis') || APPLIS.join(',')).split(',').map(s => s.trim()).filter(Boolean);

// Dépôts d'applis déjà copiés : remis dans leur état (propre, vérifié au départ) si on s'arrête ou si on ne pousse pas.
const prepares = [];
function restaurer() {
  for (const p of prepares.splice(0)) {
    git(p.repo, 'checkout', '-q', '--', '.');
    for (const f of git(p.repo, 'ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean)) {
      if (p.paths.includes(f)) rmSync(join(p.repo, f), { force: true });
    }
  }
}
const stop = msg => { console.error(`\n✗ ${msg}`); if (prepares.length) { restaurer(); console.error('  (dépôts des applis remis dans leur état de départ)'); } process.exit(1); };
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8' }).trim();
const sha1 = p => createHash('sha1').update(readFileSync(p)).digest('hex');

if (POUSSER && (SANS_TESTS || RAPIDE)) stop('--pousser exige les tests complets (sans --rapide ni --sans-tests).');
if (POUSSER && !MESSAGE) stop('--pousser exige --message "…".');
for (const a of CIBLES) if (!APPLIS.includes(a)) stop(`appli inconnue : ${a}`);

// ---------- Dépôt central ----------
if (git(CENTRAL, 'status', '--porcelain', '--', 'noyau', 'applis', 'tools', 'tests')) {
  if (POUSSER) stop('le dépôt central a des changements non commités (noyau/, applis/, tools/, tests/) : commite d\'abord.');
  console.log('⚠ Dépôt central non commité : version « essai ».');
}
const VERSION = git(CENTRAL, 'rev-parse', '--short', 'HEAD') + (git(CENTRAL, 'status', '--porcelain', '--', 'noyau', 'applis') ? '-essai' : '');
const DATE = git(CENTRAL, 'log', '-1', '--format=%cI');
console.log(`Version du moteur : ${VERSION} (${DATE})`);

if (!SANS_TESTS) {
  console.log('\nTests du noyau (node --test tests/*.test.mjs)…');
  const tests = readdirSync(join(CENTRAL, 'tests')).filter(f => f.endsWith('.test.mjs')).map(f => `tests/${f}`);
  try { execFileSync('node', ['--test', ...tests], { cwd: CENTRAL, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' }); console.log(`  ✓ OK (${tests.length} fichiers de tests)`); }
  catch (e) { console.log(e.stdout?.split('\n').filter(l => /^not ok|# fail|Error|assert/i.test(l)).slice(0, 30).join('\n')); stop('tests du noyau en échec.'); }
}

function fichiers(dir) {
  const out = [];
  const walk = d => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else out.push(relative(dir, p)); } };
  if (existsSync(dir)) walk(dir);
  return out;
}

// Fichiers gérés pour une appli : noyau + code propre (le code propre gagne s'il a le même chemin).
// Réglages de déploiement propres à une appli (applis/<appli>/deploiement.json, facultatif) :
// { "exclure": [fichiers du noyau à ne pas déployer], "tests": "cours" (défaut) | "exo" }.
function reglages(appli) {
  const p = join(CENTRAL, 'applis', appli, 'deploiement.json');
  return { exclure: [], tests: 'cours', ...(existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {}) };
}

function geres(appli) {
  const m = new Map();
  const { exclure } = reglages(appli);
  for (const f of fichiers(join(CENTRAL, 'noyau'))) if (!exclure.includes(f)) m.set(f, join(CENTRAL, 'noyau', f));
  for (const f of fichiers(join(CENTRAL, 'applis', appli))) if (f !== 'deploiement.json') m.set(f, join(CENTRAL, 'applis', appli, f));
  for (const f of m.keys()) if (INTOUCHABLES.some(r => r.test(f))) stop(`${f} : chemin réservé au contenu, le noyau ne doit pas l'écrire.`);
  return m;
}

// ---------- Préparation de chaque appli ----------
const plan = [];
for (const appli of CIBLES) {
  const repo = join(DEPOTS, `nihongo-${appli}`);
  console.log(`\n=== ${appli} (${repo})`);
  if (!existsSync(join(repo, '.git'))) stop(`dépôt introuvable : ${repo} (git clone https://github.com/Sapeuri2/nihongo-${appli} ${repo})`);
  if (git(repo, 'rev-parse', '--abbrev-ref', 'HEAD') !== 'main') stop(`${appli} : il faut être sur la branche main.`);
  if (git(repo, 'status', '--porcelain')) stop(`${appli} : le dépôt a des changements non commités :\n${git(repo, 'status', '--short')}`);
  git(repo, 'fetch', '-q', 'origin', 'main');
  try { git(repo, 'merge', '-q', '--ff-only', 'origin/main'); } catch { stop(`${appli} : impossible de se mettre à jour sur origin/main (historique divergent).`); }
  console.log(`  à jour : ${git(repo, 'log', '--oneline', '-1')}`);

  // Code modifié dans le dépôt de l'appli depuis le dernier déploiement ?
  const verPath = join(repo, VERSION_FILE);
  const avant = existsSync(verPath) ? JSON.parse(readFileSync(verPath, 'utf8')) : null;
  if (avant) {
    const touches = Object.entries(avant.fichiers).filter(([f, h]) => !existsSync(join(repo, f)) || sha1(join(repo, f)) !== h).map(([f]) => f);
    if (touches.length) stop(`${appli} : code modifié dans le dépôt de l'appli depuis le déploiement ${avant.version} :\n  ${touches.join('\n  ')}\n  → ramener ces changements dans nihongo-central (ou les annuler), puis relancer.`);
  } else console.log('  premier déploiement (pas encore de moteur-version.json)');

  // Copie.
  const g = geres(appli);
  prepares.push({ repo, paths: [...g.keys(), VERSION_FILE] });
  const retires = avant ? Object.keys(avant.fichiers).filter(f => !g.has(f)) : [];
  for (const f of retires) { if (INTOUCHABLES.some(r => r.test(f))) stop(`${f} : refus de supprimer du contenu.`); rmSync(join(repo, f), { force: true }); }
  for (const [f, src] of g) { mkdirSync(dirname(join(repo, f)), { recursive: true }); copyFileSync(src, join(repo, f)); }
  const hashes = Object.fromEntries([...g.keys()].sort().map(f => [f, sha1(join(repo, f))]));
  writeFileSync(verPath, `${JSON.stringify({ version: VERSION, date: DATE, source: 'https://github.com/Sapeuri2/nihongo-central', avertissement: 'Fichiers gérés par l\'agent central : ne pas les modifier dans ce dépôt.', fichiers: hashes }, null, 1)}\n`);

  // Contrôles.
  const errs = [];
  const cfg = readFileSync(join(repo, 'js/config.js'), 'utf8');
  for (const [k, v] of Object.entries(CLES_APPLI[appli])) if (lireCle(cfg, k) !== v) errs.push(`js/config.js : ${k} doit rester '${v}' (trouvé : ${lireCle(cfg, k)})`);
  const sw = readFileSync(join(repo, 'sw.js'), 'utf8');
  const core = sw.match(/const CORE = \[([\s\S]*?)\];/);
  if (!core) errs.push('sw.js : liste CORE introuvable');
  else for (const f of core[1].match(/'([^']+)'/g).map(s => s.slice(1, -1)).filter(f => f !== './')) if (!existsSync(join(repo, f))) errs.push(`sw.js : CORE cite ${f}, absent (le service worker ne s'installerait plus)`);
  for (const f of fichiers(join(repo, 'js')).filter(f => f.endsWith('.js'))) {
    for (const m of readFileSync(join(repo, 'js', f), 'utf8').matchAll(/(?:import|export)[^'"]*?from\s+['"](\.[^'"]+)['"]/g)) {
      if (!existsSync(join(repo, 'js', dirname(f), m[1]))) errs.push(`js/${f} importe ${m[1]}, absent`);
    }
  }
  for (const m of readFileSync(join(repo, 'index.html'), 'utf8').matchAll(/(?:src|href)="([^"#:]+)"/g)) if (!existsSync(join(repo, m[1]))) errs.push(`index.html cite ${m[1]}, absent`);
  if (errs.length) stop(`${appli} : contrôles en échec :\n  ${errs.join('\n  ')}`);
  console.log('  ✓ clés de stockage, cache hors ligne, imports');
  const changes = git(repo, 'status', '--short');
  console.log(changes ? `  fichiers modifiés :\n${changes.split('\n').map(l => `    ${l}`).join('\n')}` : '  aucun changement');
  plan.push({ appli, repo, retires, changes, paths: [...g.keys(), VERSION_FILE] });
}

// ---------- Tests dans chaque appli (en parallèle) ----------
function run(cmd, a, cwd, env) {
  return new Promise(res => {
    const p = spawn(cmd, a, { cwd, env: { ...process.env, ...env } });
    let out = '';
    p.stdout.on('data', d => { out += d; });
    p.stderr.on('data', d => { out += d; });
    p.on('close', code => res({ code, out }));
  });
}
if (!SANS_TESTS) {
  console.log(`\nTests des applis (${RAPIDE ? 'courts : ETAPES=10' : 'parcours complets'})…`);
  const res = await Promise.all(plan.map(async (p, i) => {
    if (reglages(p.appli).tests === 'exo') {
      // Le Challenger n'a pas de cours : son test navigateur monte les 4 applis et simule l'IA.
      const t = await run('node', ['tests/exo.mjs'], CENTRAL, { DEPOTS, ...(RAPIDE ? { RAPIDE: '1' } : {}) });
      return { ...p, v: { code: 0, out: '(pas de contenu à vérifier)' }, t };
    }
    const v = await run('node', ['tools/verifier.mjs'], p.repo, {});
    const t = await run('node', ['tools/test-parcours.mjs'], p.repo, { PORT: String(8850 + i), ...(RAPIDE ? { ETAPES: '10' } : {}) });
    // Fonctions de l'interface (défilement, Leçon suivante, 📌, ⭐, FR, débordements à 412 et 360 px).
    const f = await run('node', ['tests/fonctions.mjs', p.appli], CENTRAL, { DEPOTS });
    t.code = t.code || f.code;
    t.out += `\n${f.out}`;
    return { ...p, v, t };
  }));
  let ok = true;
  for (const r of res) {
    const last = s => s.trim().split('\n').slice(-4).join('\n    ');
    console.log(`\n  ${r.appli} : verifier ${r.v.code ? '✗' : '✓'}  parcours ${r.t.code ? '✗' : '✓'}\n    ${last(r.v.out)}\n    ${last(r.t.out)}`);
    if (r.v.code || r.t.code) ok = false;
  }
  if (!ok) stop('tests en échec : rien n\'est poussé.');
}

// ---------- Commit et push ----------
if (!POUSSER) {
  if (opt('garder')) console.log('\nEssai terminé (--garder) : copie laissée dans les dépôts, rien n\'est commité.');
  else { restaurer(); console.log('\nEssai terminé : rien n\'est commité, dépôts des applis remis dans leur état de départ (--garder pour inspecter).'); }
  process.exit(0);
}
prepares.length = 0; // à partir d'ici on commite : plus de remise à l'état de départ
const aPousser = plan.filter(p => p.changes);
for (const p of aPousser) {
  for (const f of p.retires) git(p.repo, 'rm', '-q', '--cached', '--ignore-unmatch', f);
  git(p.repo, 'add', '--', ...p.paths.filter(f => existsSync(join(p.repo, f))));
  execFileSync('git', ['commit', '-q', '-F', '-'], { cwd: p.repo, input: MESSAGE.replace('{version}', VERSION) });
}
for (const p of aPousser) {
  let pushed = false;
  for (let k = 0; k < 4 && !pushed; k++) {
    try {
      git(p.repo, 'fetch', '-q', 'origin', 'main');
      git(p.repo, 'rebase', '-q', 'origin/main');
      git(p.repo, 'push', '-q', 'origin', 'HEAD:main');
      pushed = true;
    } catch (e) { console.log(`  ${p.appli} : push refusé (${e.message.split('\n')[0]}), nouvel essai…`); }
  }
  console.log(`  ${p.appli} : ${pushed ? `poussé (${git(p.repo, 'log', '--oneline', '-1')})` : '✗ PAS POUSSÉ'}`);
  if (!pushed) stop(`${p.appli} : push impossible. Les autres applis sont peut-être déjà à jour : relancer après correction.`);
}
console.log(`\n✓ Moteur ${VERSION} déployé dans : ${aPousser.map(p => p.appli).join(', ') || 'aucune appli (rien à changer)'}.`);
