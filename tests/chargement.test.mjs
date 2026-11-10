// Au démarrage, la progression et Ma liste déjà enregistrées sur l'appareil doivent être relues telles quelles.
// (Un import se fait une seule fois par fichier de test : le stockage est rempli AVANT de charger les modules.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monter, fauxStockage, charger, canon } from './outils.mjs';
import { PROG, LISTE } from './donnees.mjs';

const futur = { ...structuredClone(PROG.pc), etoiles: { 'n5-02': { on: true, t: 3500 } } };
const stock = fauxStockage({ 'ng-state-v1': JSON.stringify(futur), 'nihongo-ma-liste-v1': JSON.stringify(LISTE.pc) });
const dir = monter('grammaire');
const S = await charger(dir, 'js/state.js');
const L = await charger(dir, 'js/liste.js');

test('progression enregistrée relue telle quelle au démarrage (y compris les champs inconnus)', () => {
  const s = S.get();
  assert.equal(canon(s.lessons), canon(PROG.pc.lessons));
  assert.equal(canon(s.items), canon(PROG.pc.items));
  assert.equal(canon(s.tests), canon(PROG.pc.tests));
  assert.equal(s.settings.furigana, false);
  assert.deepEqual(s.etoiles, futur.etoiles);
  assert.ok(!stock.has('ng-state-v1:secours'), 'aucune copie de secours ne doit être faite pour des données lisibles');
});

test('Ma liste enregistrée relue telle quelle au démarrage', () => {
  assert.deepEqual(Object.keys(L.get().items).sort(), Object.keys(LISTE.pc.items).sort());
  assert.equal(L.get().items['日本'].stats.vu, 3);
  assert.deepEqual(L.get().supprimes, LISTE.pc.supprimes);
  assert.ok(!stock.has('nihongo-ma-liste-v1:secours'));
});

test('une réponse enregistrée garde tout le reste', () => {
  S.recordAnswer('n5-02-e03', true);
  const s = JSON.parse(stock.get('ng-state-v1'));
  assert.equal(canon(s.lessons), canon(PROG.pc.lessons));
  assert.equal(s.items['n5-01-e01'].box, 2);
  assert.equal(s.items['n5-02-e03'].box, 1);
  assert.deepEqual(s.etoiles, futur.etoiles);
});
