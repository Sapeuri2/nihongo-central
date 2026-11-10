// Données illisibles sur l'appareil : elles sont mises de côté (clé « :secours ») au lieu d'être écrasées.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monter, fauxStockage, charger } from './outils.mjs';

const stock = fauxStockage({ 'ng-state-v1': '{"lessons": {abîmé', 'nihongo-ma-liste-v1': 'pas du JSON' });
const dir = monter('grammaire');
const S = await charger(dir, 'js/state.js');
const L = await charger(dir, 'js/liste.js');

test('progression illisible : appli utilisable, données brutes gardées dans ng-state-v1:secours', () => {
  assert.deepEqual(Object.keys(S.get().lessons), []);
  assert.equal(stock.get('ng-state-v1:secours'), '{"lessons": {abîmé');
  S.recordAnswer('n5-01-e01', true);
  assert.equal(stock.get('ng-state-v1:secours'), '{"lessons": {abîmé', 'la copie de secours ne doit pas être écrasée');
});

test('Ma liste illisible : données brutes gardées dans nihongo-ma-liste-v1:secours', () => {
  assert.deepEqual(L.list(), []);
  assert.equal(stock.get('nihongo-ma-liste-v1:secours'), 'pas du JSON');
});
