// Ce qui ne doit JAMAIS changer : la progression de l'utilisateur y est rattachée.
// Utilisé par les tests (tests/) et par l'outil de déploiement (tools/deployer.mjs).

export const APPLIS = ['grammaire', 'vocabulaire', 'kanji', 'exo'];
// Les applis de cours (le Challenger « exo » n'a pas de cours à lui).
export const COURS = ['grammaire', 'vocabulaire', 'kanji'];

// Valeurs de js/config.js de chaque appli.
export const CLES_APPLI = {
  grammaire: { storageKey: 'ng-state-v1', syncKey: 'ng-sync', gistFile: 'nihongo-grammaire-progression.json', appId: 'grammaire', rappelsKey: 'ng-rappels-v1' },
  vocabulaire: { storageKey: 'nv-state-v1', syncKey: 'nv-sync', gistFile: 'nihongo-vocabulaire-progression.json', appId: 'vocabulaire', rappelsKey: 'nv-rappels-v1' },
  kanji: { storageKey: 'nk-state-v1', syncKey: 'nk-sync', gistFile: 'nihongo-kanji-progression.json', appId: 'kanji' },
  exo: { storageKey: 'nx-state-v1', syncKey: 'nx-sync', gistFile: 'nihongo-exo-progression.json', appId: 'exo' },
};

// Textes qui doivent rester présents (à l'identique) dans le code JS du noyau : clés communes,
// clés dérivées de config.js, clé de la série en cours. Peu importe dans quel fichier de js/.
export const TEXTES_NOYAU = [
  "const KEY = 'nihongo-ma-liste-v1';",
  "const LISTE_FILE = 'nihongo-ma-liste.json';",
  "const LISTE_GIST_KEY = 'nihongo-ma-liste-gist';",
  'const CFG_KEY = CONFIG.syncKey;',
  'const FILE = CONFIG.gistFile;',
  'const KEY = CONFIG.storageKey;',
  'const SESSION_KEY = `${CONFIG.storageKey}:seance`;',
];

// Chemins que l'outil de déploiement ne doit jamais écrire ni supprimer dans un dépôt d'appli (le contenu).
export const INTOUCHABLES = [/^data\//, /^PROGRAMME\.md$/, /^README\.md$/, /^CLAUDE\.md$/, /^PASSATION\.md$/, /^docs\//,
  /^tools\/(generer-|ordre-|verifier-appli|kanji\.mjs|contenu\/)/, /^\.git\//];

// Lit une valeur 'texte' d'un fichier config.js sans l'exécuter.
export function lireCle(configTexte, cle) {
  const m = configTexte.match(new RegExp(`^\\s*${cle}:\\s*'([^']*)'`, 'm'));
  return m ? m[1] : null;
}
