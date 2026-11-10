// Mise en forme du contenu (js/text.js) : furigana, gras, surligné, trous, échappement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monter, charger } from './outils.mjs';

const T = await charger(monter('grammaire'), 'js/text.js');

test('furigana, gras, surligné', () => {
  assert.equal(T.rich('{日本|にほん}は**大**==事=='), '<ruby>日本<rt>にほん</rt></ruby>は<strong>大</strong><mark>事</mark>');
});

test('texte brut : furigana et balisage retirés', () => {
  assert.equal(T.plain('{学生|がくせい}です **ね**'), '学生です ね');
});

test('échappement HTML (le contenu ne peut pas injecter de code)', () => {
  assert.equal(T.rich('<b>"x"</b>'), '&lt;b&gt;&quot;x&quot;&lt;/b&gt;');
});

test('phrase à trous : vide, remplie, « (rien) »', () => {
  assert.equal(T.richBlank('A＿B'), 'A<span class="blank"></span>B');
  assert.equal(T.richBlank('A＿B', 'は'), 'A<span class="blank filled">は</span>B');
  assert.equal(T.richBlank('A＿B', '(rien)'), 'A<span class="blank filled">∅</span>B');
});
