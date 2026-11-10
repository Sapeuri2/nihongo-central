// Une version du moteur ne doit jamais effacer ce qu'elle ne connaît pas : une version plus récente,
// ouverte sur un autre appareil ou dans un autre onglet, a pu ajouter des champs (ex. étoiles sur les leçons).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monter, fauxStockage, charger } from './outils.mjs';
import { PROG, LISTE } from './donnees.mjs';

const stock = fauxStockage();
const dir = monter('grammaire');
const S = await charger(dir, 'js/state.js');
const L = await charger(dir, 'js/liste.js');
const clone = x => structuredClone(x);

// Progression écrite par une version plus récente : champs inconnus à tous les niveaux.
const futur = () => ({
  ...clone(PROG.pc),
  etoiles: { 'n5-02': { on: true, t: 3500 } },
  journal: [[1, 'n5-01-e01', 1]],
  lessons: { ...clone(PROG.pc.lessons), 'n5-02': { ...PROG.pc.lessons['n5-02'], note: 'à revoir' } },
  items: { ...clone(PROG.pc.items), 'n5-01-e01': { ...PROG.pc.items['n5-01-e01'], carte: '日' } },
  settings: { ...PROG.pc.settings, traduction: false },
});

test('progression : lecture → champs inconnus gardés à tous les niveaux', () => {
  S.replace(futur());
  const s = JSON.parse(stock.get('ng-state-v1'));
  assert.deepEqual(s.etoiles, { 'n5-02': { on: true, t: 3500 } });
  assert.deepEqual(s.journal, [[1, 'n5-01-e01', 1]]);
  assert.equal(s.lessons['n5-02'].note, 'à revoir');
  assert.equal(s.items['n5-01-e01'].carte, '日');
  assert.equal(s.settings.traduction, false);
});

test('progression : une réponse et une leçon finie ne font rien perdre', () => {
  S.replace(futur());
  S.recordAnswer('n5-01-e01', true);
  S.finishLesson('n5-02', 0.9, 0.7);
  S.setSetting('furigana', true);
  const s = JSON.parse(stock.get('ng-state-v1'));
  assert.ok(s.etoiles && s.journal, 'champs inconnus de premier niveau');
  assert.equal(s.lessons['n5-02'].done, true);
  assert.equal(s.settings.traduction, false);
});

test('progression : fusion → champs inconnus gardés, quel que soit le côté', () => {
  const f = futur();
  for (const m of [S.merge(f, clone(PROG.tel)), S.merge(clone(PROG.tel), f), S.merge(f, null), S.merge(null, f)]) {
    assert.deepEqual(m.etoiles, f.etoiles);
    assert.deepEqual(m.journal, f.journal);
  }
  // Leçon présente des deux côtés : les champs inconnus de l'entrée la plus récente sont gardés.
  const m = S.merge(f, clone(PROG.tel));
  assert.equal(m.lessons['n5-02'].note, 'à revoir');
  assert.equal(m.lessons['n5-02'].done, true);
});

test('progression : champ inconnu des deux côtés → celui du Gist (b) l\'emporte', () => {
  const local = { ...clone(PROG.pc), etoiles: { a: 1 } };
  const gist = { ...clone(PROG.tel), etoiles: { b: 2 } };
  assert.deepEqual(S.merge(local, gist).etoiles, { b: 2 });
});

test('progression : données actuelles (sans champ inconnu) → aucun champ ajouté', () => {
  const m = S.merge(clone(PROG.pc), clone(PROG.tel));
  assert.deepEqual(Object.keys(m).sort(), ['items', 'lessons', 'resetAt', 'settings', 'stats', 'tests', 'v']);
  assert.deepEqual(Object.keys(m.lessons['n5-02']).sort(), ['best', 'done', 't']);
});

test('Ma liste : champs inconnus gardés à la lecture, à la réponse et à la fusion', () => {
  const futurL = clone(LISTE.pc);
  futurL.items['日本'].exemple = '日本に行きます。';
  futurL.dossiers = ['N4'];
  L.replace(futurL);
  L.record('日本', true);
  let s = JSON.parse(stock.get('nihongo-ma-liste-v1'));
  assert.equal(s.items['日本'].exemple, '日本に行きます。');
  assert.deepEqual(s.dossiers, ['N4']);
  assert.equal(s.items['日本'].stats.vu, 4);
  for (const m of [L.merge(futurL, clone(LISTE.tel)), L.merge(clone(LISTE.tel), futurL)]) {
    assert.equal(m.items['日本'].exemple, '日本に行きます。');
    assert.deepEqual(m.dossiers, ['N4']);
  }
  s = L.merge(clone(LISTE.pc), clone(LISTE.tel));
  assert.deepEqual(Object.keys(s).sort(), ['items', 'supprimes', 'v']);
});
