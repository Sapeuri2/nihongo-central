// Challenger : fonctions sans affichage (réponses tapées, questions de l'IA, choix des cibles, fusions).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monter, charger } from './outils.mjs';

const O = await charger(monter('exo'), 'js/exo-outils.js');

test('réponse tapée : kana, katakana, espaces, ponctuation, pleine chasse', () => {
  const q = { type: 'saisie', script: 'kana', reponses: ['{学生|がくせい}', 'がくせい'] };
  for (const t of ['がくせい', ' がくせい。', 'ガクセイ', '学生', 'がく せい']) assert.equal(O.verifierSaisie(t, q), 'ok', t);
  assert.equal(O.verifierSaisie('がっこう', q), 'faux');
  assert.equal(O.verifierSaisie('', q), 'faux');
});

test('réponse libre différente des réponses prévues : « à vérifier » par l\'IA', () => {
  const q = { type: 'saisie', script: 'libre', reponses: ['日本に行きます'] };
  assert.equal(O.verifierSaisie('日本に行きます！', q), 'ok');
  assert.equal(O.verifierSaisie('日本へ行きます', q), 'doute');
});

test('questions de l\'IA : les bonnes passent, les mauvaises sont jetées', () => {
  const choix = { type: 'choix', cible: 'G:n5-12', consigne: 'Complète', jp: '{雨|あめ}が＿。', choix: ['ふります', 'あります', 'います', 'します'], bonne: 0, explication: 'x' };
  assert.ok(O.validerQuestion(choix));
  assert.equal(O.validerQuestion({ ...choix, bonne: 4 }), null, 'indice hors limites');
  assert.equal(O.validerQuestion({ ...choix, choix: ['あ', 'あ', 'い', 'う'] }), null, 'deux choix identiques');
  assert.equal(O.validerQuestion({ ...choix, choix: ['{雨|あめ}', '雨', 'い', 'う'] }), null, 'identiques sans furigana');
  assert.equal(O.validerQuestion({ ...choix, jp: '{雨|あめ が' }), null, 'furigana mal formés');
  assert.ok(O.validerQuestion({ type: 'saisie', consigne: 'Lis', jp: '**学生**', reponses: ['がくせい'], explication: '' }));
  assert.equal(O.validerQuestion({ type: 'saisie', consigne: 'Lis', reponses: [] }), null);
  assert.ok(O.validerQuestion({ type: 'ordre', consigne: 'Ordre', morceaux: ['私', 'は', '学生', 'です'] }));
  assert.equal(O.validerQuestion({ type: 'ordre', consigne: 'Ordre', morceaux: ['a', 'b'] }), null);
  assert.equal(O.validerQuestion({ type: 'dessin', consigne: 'x' }), null);
});

test('répartition d\'une séance de 35 questions', () => {
  const parts = { reprise: 0.25, nouveau: 0.2, grammaire: 0.5, saisie: 0.4 };
  const q = O.quotas(35, parts, 100);
  assert.deepEqual([q.reprise, q.nouveau, q.grammaire, q.epingle, q.niveau, q.saisie], [9, 7, 10, 5, 4, 10]);
  const sans = O.quotas(35, parts, 0);
  assert.equal(sans.reprise, 0);
  assert.equal(sans.nouveau + sans.grammaire + sans.epingle + sans.niveau, 35);
  assert.equal(O.quotas(30, { reprise: 0.25, nouveau: 0.2, saisie: 0.33 }, 100).grammaire, 0); // sans part de grammaire
});

test('reprises : ce qui est à revoir, le plus fragile d\'abord', () => {
  const now = 1e12;
  const banque = { a: {}, b: {}, c: {}, d: {} };
  const items = { a: { box: 2, due: now - 1 }, b: { box: 0, due: now + 9e9 }, c: { box: 4, due: now + 1 } };
  assert.deepEqual(O.reprises(banque, items, now), ['b', 'a']);
});

test('fusions entre appareils : banque réunie, carnet le plus récent, 20 bilans au plus', () => {
  assert.deepEqual(O.fusionBanque({ a: 1 }, { b: 2 }), { a: 1, b: 2 });
  assert.deepEqual(O.fusionBanque(undefined, { b: 2 }), { b: 2 });
  assert.equal(O.fusionCarnet({ texte: 'vieux', t: 1 }, { texte: 'neuf', t: 2 }).texte, 'neuf');
  assert.equal(O.fusionCarnet({ texte: 'neuf', t: 3 }, { texte: 'vieux', t: 2 }).texte, 'neuf');
  const bilans = Object.fromEntries(Array.from({ length: 25 }, (_, i) => [`b${i}`, { t: i }]));
  const f = O.fusionBilans(bilans, { z: { t: 100 } });
  assert.equal(Object.keys(f).length, 20);
  assert.ok(f.z && !f.b0);
});

test('banque limitée : on retire d\'abord le plus maîtrisé, puis le plus ancien', () => {
  const banque = { a: { t: 1 }, b: { t: 2 }, c: { t: 3 } };
  const items = { a: { box: 5 }, b: { box: 0 }, c: { box: 0 } };
  assert.deepEqual(Object.keys(O.elaguerBanque(banque, items, 2)).sort(), ['b', 'c']);
});

test('consigne qui donne la réponse : question écartée', () => {
  const base = { type: 'choix', cible: 'K:k4-05', jp: '公園の＿に魚がいます。', choix: ['川', '地', '他', '池'], bonne: 3, explication: 'x' };
  assert.ok(O.validerQuestion({ ...base, consigne: 'Quel kanji signifie « étang » ?' }));
  assert.equal(O.validerQuestion({ ...base, consigne: 'Quel kanji signifie « étang » (いけ) ?' }), null, 'lecture entre parenthèses');
  assert.equal(O.validerQuestion({ ...base, consigne: 'Choisis 池.' }), null, 'réponse dans la consigne');
  const saisie = { type: 'saisie', jp: '午後＿に会いましょう。', reponses: ['さんじはん'], script: 'kana', explication: '' };
  assert.ok(O.validerQuestion({ ...saisie, consigne: '＿に入るものは？（ひらがな）' }));
  assert.equal(O.validerQuestion({ ...saisie, consigne: 'Écris さんじはん.' }), null);
});
