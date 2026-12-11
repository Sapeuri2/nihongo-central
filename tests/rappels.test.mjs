// Rappels surprise : format des fichiers data/rappels-<niveau>.json, mise en forme, tirage (js/rappels-banque.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { brut, choixHTML, phraseHTML, questionsValides, tirer, txt, verifierBanque } from '../noyau/js/rappels-banque.js';

const bonne = {
  id: 'g4-r001',
  q: 'Choisis la forme qui convient.',
  jp: '{雨|あめ}が＿、{試合|しあい}は{中止|ちゅうし}になるそうです。',
  choices: ['{降|ふ}ったら', '{降|ふ}って', '{降|ふ}るので', '{降|ふ}らないで'],
  a: 0,
  fr: 'S\'il pleut, il paraît que le match sera annulé.',
  explain: '〜たら : condition.',
  notions: ['〜たら', '〜そうです'],
};

test('une question bien écrite passe', () => {
  assert.deepEqual(verifierBanque({ niveau: 'N4', questions: [bonne] }, 'g'), []);
});

test('les erreurs de format sont signalées', () => {
  const cas = [
    [{ ...bonne, a: 4 }, /hors limites/],
    [{ ...bonne, choices: ['a', 'b', 'c', 'd', 'e'] }, /entre 2 et 4/],
    [{ ...bonne, choices: ['{来|き}て', '{来|く}て'] }, /identiques/],
    [{ ...bonne, explain: '' }, /explication/],
    [{ ...bonne, notions: ['〜たら'] }, /2 notions/],
    [{ ...bonne, jp: '{雨|あめ が＿' }, /furigana mal formés/],
    [{ ...bonne, jp: '＿が＿', choices: ['a', 'b'] }, /tableau de 2/],
    [{ ...bonne, jp: '=={駅|えき}==の{前|まえ}', choices: ['えき', 'いき'] }, /kanji à lire/],
  ];
  for (const [q, re] of cas) {
    const errs = verifierBanque({ questions: [bonne, q].map((x, i) => ({ ...x, id: `g4-r00${i}` })) }, 'g');
    assert.ok(errs.some(e => re.test(e)), `${re} attendu, obtenu : ${errs.join(' / ') || 'rien'}`);
  }
  assert.match(verifierBanque({ questions: [{ ...bonne, id: 'v4-r001' }] }, 'g').join(), /commencer par « g »/);
  assert.match(verifierBanque({ questions: [bonne, bonne] }).join(), /id en double/);
  assert.match(verifierBanque({})[0], /questions/);
});

test('plusieurs trous : un tableau de morceaux par choix', () => {
  const q = { ...bonne, jp: '{本|ほん}を＿ながら、{音楽|おんがく}を＿。', choices: [['{読|よ}み', '{聞|き}きます'], ['{読|よ}んで', '{聞|き}きます']] };
  assert.deepEqual(verifierBanque({ questions: [q] }), []);
  assert.equal(brut(q.choices[0][0]), '読み');
  assert.equal(choixHTML(q.choices[0]), '<ruby>読<rt>よ</rt></ruby>み <span class="r-sep">…</span> <ruby>聞<rt>き</rt></ruby>きます');
  const h = phraseHTML(q, q.choices[0]);
  assert.equal((h.match(/class="blank filled"/g) || []).length, 2);
  assert.equal((phraseHTML(q).match(/class="blank"/g) || []).length, 2);
});

test('furigana au-dessus du kanji, texte échappé', () => {
  assert.equal(txt('{雨|あめ}'), '<ruby>雨<rt>あめ</rt></ruby>');
  assert.equal(txt('<b>'), '&lt;b&gt;');
  assert.equal(txt('==駅=='), '<mark>駅</mark>');
});

test('questions invalides écartées, les autres servent', () => {
  const qs = questionsValides({ questions: [bonne, { ...bonne, id: 'g4-r002', a: 9 }] }, 'grammaire');
  assert.deepEqual(qs.map(q => q.id), ['g4-r001']);
  assert.equal(qs[0].appli, 'grammaire');
  assert.deepEqual(questionsValides(null, 'kanji'), []);
});

test('tirage : les récentes sont écartées, les ratées reviennent plus', () => {
  const qs = ['a', 'b', 'c'].map(id => ({ id }));
  for (let i = 0; i < 50; i++) assert.notEqual(tirer(qs, {}, ['a', 'b']).id, 'a');
  assert.equal(tirer(qs, {}, ['a', 'b', 'c'], () => 0).id, 'a'); // toutes récentes : on tire quand même
  const stats = { a: { ok: 5, ko: 0 }, b: { ok: 0, ko: 4 }, c: { ok: 5, ko: 0 } };
  let b = 0;
  for (let i = 0; i < 2000; i++) if (tirer(qs, stats, [], Math.random).id === 'b') b++;
  assert.ok(b > 1200, `la question ratée devrait sortir le plus souvent (${b}/2000)`);
  assert.equal(tirer([], {}), null);
});

test('kanji connus (N5 + 20 % du début du N4 + leçons faites) : sans lecture, touchables', async () => {
  const { kanjiConnus, kanjiDeLecon } = await import('../noyau/js/rappels-banque.js');
  assert.equal(kanjiDeLecon({ sections: [{ h: '町 · ville' }, { h: 'Révision' }, { h: '村 · village' }] }), '町村');
  const carte = { n5: '日本人', lecons: { 'k4-01': '町村市区県', 'k4-02': '歩走止進運' } }; // 10 kanji N4 → 2 au début
  const s = kanjiConnus(carte);
  assert.deepEqual([...s].sort(), [...'日本人町村'].sort());
  assert.ok(kanjiConnus(carte, ['k4-02']).has('運'));
  assert.equal(kanjiConnus(null), null);
  assert.equal(txt('{日本|にほん}', s), '<ruby class="r-cache">日本<rt>にほん</rt></ruby>');
  assert.equal(txt('{日本語|にほんご}', s), '<ruby>日本語<rt>にほんご</rt></ruby>'); // 語 inconnu : furigana affichés
  assert.equal(txt('{日本|にほん}'), '<ruby>日本<rt>にほん</rt></ruby>'); // sans liste : furigana affichés
});
