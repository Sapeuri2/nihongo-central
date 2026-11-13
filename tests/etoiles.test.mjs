// Étoiles sur les leçons : synchronisées entre appareils, et seul l'utilisateur les enlève
// (un retrait daté l'emporte sur une étoile plus ancienne venue d'un autre appareil).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monter, fauxStockage, charger } from './outils.mjs';
import { PROG } from './donnees.mjs';

const stock = fauxStockage();
const S = await charger(monter('grammaire'), 'js/state.js');
const clone = x => structuredClone(x);

test('mettre et enlever une étoile, enregistré sur l\'appareil', () => {
  S.replace(clone(PROG.pc));
  assert.equal(S.lessonStarred('n5-02'), false);
  S.setLessonStar('n5-02', true);
  assert.equal(S.lessonStarred('n5-02'), true);
  assert.deepEqual(S.starredLessons(), ['n5-02']);
  assert.equal(JSON.parse(stock.get('ng-state-v1')).etoiles['n5-02'].on, true);
  S.setLessonStar('n5-02', false);
  assert.deepEqual(S.starredLessons(), []);
  assert.equal(JSON.parse(stock.get('ng-state-v1')).etoiles['n5-02'].on, false, 'le retrait est gardé, daté');
});

test('fusion : étoiles des deux appareils réunies', () => {
  const pc = { ...clone(PROG.pc), etoiles: { 'n5-01': { on: true, t: 100 } } };
  const tel = { ...clone(PROG.tel), etoiles: { 'n5-03': { on: true, t: 200 } } };
  for (const m of [S.merge(pc, tel), S.merge(tel, pc)]) {
    assert.deepEqual(Object.keys(m.etoiles).sort(), ['n5-01', 'n5-03']);
  }
});

test('fusion : la décision la plus récente l\'emporte (un retrait ne fait pas revenir l\'étoile, une remise oui)', () => {
  const ancien = { ...clone(PROG.pc), etoiles: { 'n5-02': { on: true, t: 100 } } };
  const retire = { ...clone(PROG.tel), etoiles: { 'n5-02': { on: false, t: 300 } } };
  assert.equal(S.merge(ancien, retire).etoiles['n5-02'].on, false);
  assert.equal(S.merge(retire, ancien).etoiles['n5-02'].on, false);
  const remis = { ...clone(PROG.pc), etoiles: { 'n5-02': { on: true, t: 500 } } };
  assert.equal(S.merge(retire, remis).etoiles['n5-02'].on, true);
});

test('fusion : une remise à zéro efface les étoiles plus anciennes', () => {
  const pc = { ...clone(PROG.pc), etoiles: { 'n5-01': { on: true, t: 1000 }, 'n5-03': { on: true, t: 5000 } } };
  const m = S.merge(pc, clone(PROG.telReset));
  assert.deepEqual(Object.keys(m.etoiles), ['n5-03']);
});

test('sans étoile nulle part : pas de champ etoiles ajouté (rien ne change pour les données actuelles)', () => {
  assert.ok(!('etoiles' in S.merge(clone(PROG.pc), clone(PROG.tel))));
});

test('champ propre à une appli : sa règle de fusion est utilisée, les autres applis ne changent pas', () => {
  S.fusionChamp('banque', (x = {}, y = {}) => ({ ...x, ...y }));
  const m = S.merge({ ...clone(PROG.pc), banque: { a: 1 } }, { ...clone(PROG.tel), banque: { b: 2 } });
  assert.deepEqual(m.banque, { a: 1, b: 2 });
  assert.ok(!('banque' in S.merge(clone(PROG.pc), clone(PROG.tel))), 'pas de champ ajouté quand aucun côté ne l\'a');
});

test('niveau ouvert en avance (« Commencer le N4 ») : enregistré, synchronisé, la décision la plus récente l\'emporte', () => {
  S.replace(clone(PROG.pc));
  assert.equal(S.niveauOuvert('N4'), false);
  S.setNiveauOuvert('N4', true);
  assert.equal(S.niveauOuvert('N4'), true);
  assert.equal(JSON.parse(stock.get('ng-state-v1')).niveaux.N4.on, true);
  const ouvert = { ...clone(PROG.pc), niveaux: { N4: { on: true, t: 100 } } };
  const ferme = { ...clone(PROG.tel), niveaux: { N4: { on: false, t: 300 } } };
  for (const m of [S.merge(ouvert, ferme), S.merge(ferme, ouvert)]) assert.equal(m.niveaux.N4.on, false);
  assert.equal(S.merge(ouvert, clone(PROG.tel)).niveaux.N4.on, true, 'l\'autre appareil (sans le champ) ne referme rien');
  const m = S.merge(ouvert, clone(PROG.tel));
  assert.deepEqual(Object.keys(m.lessons).sort(), Object.keys(S.merge(clone(PROG.pc), clone(PROG.tel)).lessons).sort(), 'progression intacte');
});
