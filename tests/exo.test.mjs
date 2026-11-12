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
  const parts = { reprise: 0.25, nouveau: 0.2, grammaire: 0.5, saisie: 0.4, trous: 3 };
  const q = O.quotas(35, parts, 100);
  assert.deepEqual([q.reprise, q.nouveau, q.choisies, q.grammaire, q.epingle, q.niveau, q.saisie, q.trous], [9, 7, 0, 10, 4, 5, 10, 3]);
  const sans = O.quotas(35, parts, 0);
  assert.equal(sans.reprise, 0);
  assert.equal(sans.nouveau + sans.grammaire + sans.epingle + sans.niveau, 35);
  const f = O.quotas(35, parts, 100, { focus: true });
  assert.ok(f.choisies >= 14 && f.choisies > f.grammaire + f.epingle + f.niveau, 'leçons choisies : la plus grosse part');
  assert.equal(f.reprise + f.nouveau + f.choisies + f.grammaire + f.epingle + f.niveau, 35);
  assert.equal(O.quotas(30, { reprise: 0.25, nouveau: 0.2, saisie: 0.33 }, 100).grammaire, 0); // sans part de grammaire
});

test('questions à trous : validation et correction trou par trou', () => {
  const q = {
    type: 'trous', cible: 'G:n5-20', consigne: 'Ici, c’est interdit de fumer.', jp: '**森**の中で、たばこを①【吸う】。ここは②です。',
    trous: [{ reponses: ['すってはいけません', '吸ってはいけません'], script: 'kana' }, { reponses: ['きんえん', '禁煙'] }, { indication: '読み：森', reponses: ['もり'] }],
    explication: 'interdiction',
  };
  const v = O.validerQuestion(q);
  assert.ok(v && v.trous.length === 3 && v.trous[1].script === 'kana');
  assert.equal(O.validerQuestion({ ...q, trous: q.trous.slice(0, 1) }), null, 'au moins 2 trous');
  assert.equal(O.validerQuestion({ ...q, jp: 'たばこを①。' }), null, 'trou sans marque ni indication');
  assert.equal(O.validerQuestion({ ...q, jp: q.jp + '④' }), null, 'marque sans trou');
  assert.equal(O.validerQuestion({ ...q, trous: [q.trous[0], q.trous[1], { indication: '読み：森 (もり)', reponses: ['もり'] }] }), null, 'indication qui donne la réponse');
  assert.equal(O.validerQuestion({ ...q, consigne: 'Mets 吸う à la forme てはいけない.' }), null, 'consigne qui nomme la forme');
  assert.deepEqual(O.verifierTrous(['すってはいけません', '禁煙', 'もり'], v), { res: 'ok', detail: ['ok', 'ok', 'ok'] });
  assert.equal(O.verifierTrous(['すってもいいです', 'きんえん', 'もり'], v).res, 'faux');
  assert.deepEqual(O.verifierTrous(['すってはいけません', 'きんえん', 'しん'], v).detail, ['ok', 'ok', 'faux']);
});

test('la forme à produire n\'est jamais nommée dans la consigne', () => {
  for (const c of ['Mets à la forme て.', 'Complète avec la forme ている', 'Choisis : て形', 'Mets au passé', 'Conjugue au négatif', 'ない形で書いて']) assert.ok(O.formeNommee(c), c);
  for (const c of ['Complète la phrase.', 'Ici, c’est interdit.', 'Traduis : il est allé en ville.', 'Écris la lecture en hiragana (ひらがな).', '＿に入るものは？']) assert.ok(!O.formeNommee(c), c);
  assert.ok(O.validerQuestion({ type: 'saisie', consigne: 'Il habite ici depuis 3 ans.', jp: 'ここに＿【住む】。', reponses: ['すんでいます'] }));
  assert.equal(O.validerQuestion({ type: 'saisie', consigne: 'Forme ている de 住む', jp: 'ここに＿。', reponses: ['すんでいます'] }), null);
  assert.ok(O.validerQuestion({ type: 'choix', consigne: 'Choisis la forme qui convient.', jp: 'ここで＿。', choix: ['すってはいけません', 'すってもいいです', 'すっています', 'すってください'], bonne: 0 }), 'en choix, comparer des formes reste permis');
});

test('tirage pondéré : sans doublon, les poids comptent, tout peut revenir', () => {
  const lecons = ['a', 'b', 'c', 'd', 'e'];
  let graine = 3;
  const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  const n = { a: 0, b: 0, c: 0, d: 0, e: 0 };
  for (let k = 0; k < 2000; k++) {
    const t = O.tirerPondere(lecons, l => (l === 'a' ? 10 : 1), 2, alea);
    assert.equal(new Set(t).size, 2);
    t.forEach(l => n[l]++);
  }
  assert.ok(n.a > n.b * 2, 'la leçon faible revient plus souvent');
  assert.ok(Object.values(n).every(x => x > 0), 'toutes les leçons reviennent');
  assert.deepEqual(O.tirerPondere(lecons, () => 1, 9).length, 5);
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

test('Claude : schéma adapté aux sorties structurées, coût d\'un appel', async () => {
  const IA = await charger(monter('exo'), 'js/exo-ia.js');
  const St = await charger(monter('exo'), 'js/exo-strategie.js');
  const s = IA.schemaClaude(St.SCHEMA_SEANCE);
  const objets = [];
  (function parcourir(x) { if (x && typeof x === 'object') { if (x.type === 'object') objets.push(x); Object.values(x).forEach(parcourir); } })(s);
  assert.ok(objets.length >= 3 && objets.every(o => o.additionalProperties === false), 'chaque objet fermé');
  assert.ok(s.properties.questions.items.properties.trous, 'le champ « trous » reste là');
  assert.equal(St.SCHEMA_SEANCE.additionalProperties, undefined, 'le schéma de Gemini n’est pas modifié');
  // Sonnet 5.5 : 2 $ / 10 $ par million de tokens.
  assert.equal(IA.coutClaude({ input_tokens: 5000, output_tokens: 7000 }, 'claude-sonnet-5-5').toFixed(3), '0.080');
  assert.equal(IA.coutClaude({ input_tokens: 1e6, output_tokens: 0 }, 'claude-haiku-5-5'), 0.1);
  assert.equal(IA.dollars(0.0805), '0,08 $');
  assert.equal(IA.dollars(0.004), '0,004 $');
});

test('crédit Claude : achats, dépenses par appareil fusionnées, correction par le vrai solde', () => {
  let pc = O.ajouterAchat({}, 5, 1);
  pc = O.ajouterDepense(pc, 'pc', 0.08, 2);
  pc = O.ajouterDepense(pc, 'pc', 0.02, 3);
  const tel = O.ajouterDepense(pc, 'tel', 0.1, 4); // le téléphone a reçu la synchro puis a dépensé
  const m = O.fusionCredit(pc, tel);
  assert.equal(O.resteCredit(m).reste.toFixed(2), '4.80');
  assert.deepEqual(O.fusionCredit(m, pc), O.fusionCredit(pc, m), 'fusion symétrique');
  assert.equal(O.resteCredit(O.fusionCredit(m, pc)).reste.toFixed(2), '4.80', 'une vieille copie ne fait pas « rembourser »');
  let c = O.corrigerCredit(m, 4.75, 5);
  c = O.ajouterDepense(c, 'tel', 0.05, 6);
  c = O.ajouterAchat(c, 10, 7);
  assert.equal(O.resteCredit(c).reste.toFixed(2), '14.70', 'solde corrigé, dépenses et achats suivants comptés');
  assert.equal(O.resteCredit({}), null, 'rien saisi : pas de reste affiché');
  assert.equal(O.resteCredit(c).parSeance.toFixed(3), '0.125');
});
