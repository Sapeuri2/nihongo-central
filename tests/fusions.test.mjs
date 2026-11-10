// La fusion de la progression et de Ma liste doit redonner exactement les résultats de référence
// (calculés avec le moteur 720473c) : c'est ce qui protège la progression entre PC et téléphone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CENTRAL, monter, fauxStockage, charger, canon } from './outils.mjs';
import { PROG, LISTE, CAS_PROG, CAS_LISTE } from './donnees.mjs';

fauxStockage();
const dir = monter('grammaire');
const S = await charger(dir, 'js/state.js');
const L = await charger(dir, 'js/liste.js');
const ATT = JSON.parse(readFileSync(join(CENTRAL, 'tests/attendus/fusions.json'), 'utf8'));
const pick = (src, k) => (k == null ? null : structuredClone(src[k]));

for (const [nom, a, b] of CAS_PROG) {
  test(`progression : fusion ${nom} identique à la référence`, () => {
    assert.equal(canon(S.merge(pick(PROG, a), pick(PROG, b))), canon(ATT.progression[nom]));
  });
}

for (const [nom, a, b] of CAS_LISTE) {
  test(`Ma liste : fusion ${nom} identique à la référence`, () => {
    assert.equal(canon(L.merge(pick(LISTE, a), pick(LISTE, b))), canon(ATT.liste[nom]));
  });
}

test('Ma liste : export Anki et texte identiques à la référence', () => {
  L.replace(ATT.liste['pc+tel']);
  assert.equal(L.toAnki(), ATT.anki['pc+tel']);
  assert.equal(L.toText(), ATT.texte['pc+tel']);
});

test('progression : fusionner deux fois ne change rien (pas de faux écart à la synchro)', () => {
  const m = S.merge(pick(PROG, 'pc'), pick(PROG, 'tel'));
  assert.equal(canon(S.merge(m, m)), canon(m));
  assert.equal(canon(S.merge(m, pick(PROG, 'tel'))), canon(m));
});

test('Ma liste : fusionner deux fois ne change rien, un mot retiré ne revient pas', () => {
  const m = L.merge(pick(LISTE, 'pc'), pick(LISTE, 'tel'));
  assert.equal(canon(L.merge(m, m)), canon(m));
  assert.equal(canon(L.merge(m, pick(LISTE, 'tel'))), canon(m));
  assert.ok(!m.items['犬'], 'un mot retiré après son ajout ne doit pas revenir');
  assert.ok(m.items['傘'], 'un mot rajouté après son retrait doit rester');
});

test('progression : une remise à zéro efface ce qui est plus ancien, sur tous les appareils', () => {
  const m = S.merge(pick(PROG, 'pc'), pick(PROG, 'telReset'));
  assert.equal(m.resetAt, 2700);
  assert.ok(!m.lessons['n5-01'] && m.lessons['n5-03']);
});

test('progression : données absentes ou abîmées → progression vide, sans erreur', () => {
  for (const x of [null, undefined, 'texte', 42, []]) {
    const m = S.merge(x, null);
    assert.deepEqual(Object.keys(m.lessons), []);
    assert.equal(m.v, 1);
  }
});
