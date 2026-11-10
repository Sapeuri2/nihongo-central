// Données d'essai : deux appareils (PC, téléphone) avec des progressions et des « Ma liste » qui se recoupent.
// Les résultats de référence (tests/attendus/) ont été calculés avec le moteur 720473c, avant toute modification :
// une nouvelle version du noyau doit redonner exactement les mêmes fusions sur ces données.

export const PROG = {
  pc: {
    v: 1, resetAt: 0,
    lessons: { 'n5-01': { done: true, best: 0.9, t: 1000 }, 'n5-02': { done: false, best: 0.5, t: 3000 } },
    tests: { 'n5-b01': { passed: false, best: 0.7, attempts: 2, t: 2000 } },
    items: {
      'n5-01-e01': { box: 2, due: 5000, seen: 3, ok: 2, ko: 1, t: 1500 },
      'n5-02-e03': { box: 0, due: 3100, seen: 1, ok: 0, ko: 1, t: 3100 },
    },
    settings: { furigana: false, t: 500 },
    stats: { streak: 3, best: 10, t: 4000 },
  },
  tel: {
    v: 1, resetAt: 0,
    lessons: { 'n5-02': { done: true, best: 0.8, t: 2500 }, 'n5-03': { done: true, best: 1, t: 4500 } },
    tests: { 'n5-b01': { passed: true, best: 0.85, attempts: 1, t: 4600 }, 'mini-n5-b02': { passed: false, best: 0.6, attempts: 1, t: 4700 } },
    items: {
      'n5-01-e01': { box: 3, due: 9000, seen: 4, ok: 3, ko: 1, t: 2600 },
      'n5-02-e03': { box: 1, due: 3000, seen: 1, ok: 1, ko: 0, t: 2000 },
      'n5-03-e01': { box: 1, due: 8000, seen: 1, ok: 1, ko: 0, t: 4400 },
    },
    settings: { furigana: true, bubble: false, t: 600 },
    stats: { streak: 0, best: 12, t: 3000 },
  },
};
// Le téléphone a été remis à zéro à t = 2700 : tout ce qui est plus ancien disparaît.
PROG.telReset = { ...PROG.tel, resetAt: 2700 };
// Ancien format incomplet (champs manquants), ou rien du tout.
PROG.ancien = { lessons: { 'n5-01': { done: true, best: 0.75 } } };

export const LISTE = {
  pc: {
    v: 1,
    items: {
      '日本': { id: '日本', jp: '{日本|にほん}', kana: 'にほん', fr: 'Japon', app: ['kanji'], src: 'k5-01-日本-lecture', at: 1000, log: [[1100, 1], [1200, 0], [1300, 1]] },
      '学生': { id: '学生', jp: '{学生|がくせい}', kana: 'がくせい', fr: '', app: ['grammaire'], src: 'n5-01', at: 2000, log: [[2100, 1]] },
      '傘': { id: '傘', jp: '{傘|かさ}', kana: 'かさ', fr: 'parapluie', app: ['vocabulaire'], src: 'v5-12', at: 500, log: [] },
    },
    supprimes: { '犬': 1500 },
  },
  tel: {
    v: 1,
    items: {
      '日本': { id: '日本', jp: '{日本|にほん}', kana: 'にほん', fr: 'Japon', app: ['vocabulaire'], src: 'v5-01', at: 900, log: [[1100, 1], [1400, 1]] },
      '学生': { id: '学生', jp: '{学生|がくせい}', kana: 'がくせい', fr: 'étudiant', app: ['grammaire'], src: 'n5-01', at: 2050, log: [[2200, 0]] },
      '犬': { id: '犬', jp: '{犬|いぬ}', kana: 'いぬ', fr: 'chien', app: ['vocabulaire'], src: 'v5-20', at: 1000, log: [[1050, 1]] },
      '猫': { id: '猫', jp: '{猫|ねこ}', kana: 'ねこ', fr: 'chat', app: ['vocabulaire'], src: 'v5-20', at: 1600, log: [] },
    },
    supprimes: { '傘': 400, '猫': 1500 },
  },
};

// Cas de fusion à figer : [nom, a, b].
export const CAS_PROG = [
  ['pc+tel', 'pc', 'tel'], ['tel+pc', 'tel', 'pc'], ['pc+telReset', 'pc', 'telReset'],
  ['pc+rien', 'pc', null], ['rien+tel', null, 'tel'], ['ancien+pc', 'ancien', 'pc'], ['pc+pc', 'pc', 'pc'],
];
export const CAS_LISTE = [['pc+tel', 'pc', 'tel'], ['tel+pc', 'tel', 'pc'], ['pc+rien', 'pc', null], ['pc+pc', 'pc', 'pc']];
