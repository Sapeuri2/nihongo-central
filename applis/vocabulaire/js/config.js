// Réglages propres à CETTE appli. Le reste de js/ et css/style.css est le moteur partagé
// (voir MOTEUR.md) : ne pas mettre ici de logique, seulement des valeurs.

export const CONFIG = {
  // Stockage : à changer pour chaque appli (elles partagent le domaine sapeuri2.github.io).
  // Ne jamais modifier une fois en ligne, sinon la progression est perdue.
  storageKey: 'nv-state-v1',
  syncKey: 'nv-sync',
  gistFile: 'nihongo-vocabulaire-progression.json',
  gistDescription: 'Progression nihongo-vocabulaire (ne pas supprimer)',
  tokenName: 'nihongo-vocabulaire',
  appId: 'vocabulaire', // nom de l'appli dans « Ma liste » (commune à grammaire, vocabulaire, kanji)

  // « Ma liste » : mots mis de côté (☆), clé et Gist communs aux applis (gérés par js/liste.js)
  listeEnabled: true,
  autoNext: 0, // ms : après une bonne réponse, passe seul à la question suivante (0 = désactivé)

  // Pédagogie
  lessonPass: 0.7, // score pour valider une leçon
  testPass: 0.8, // score pour valider un test ou un examen
  lessonRecall: 5, // anciens exercices mélangés à chaque série de leçon
  testSize: 30, // test de bloc
  miniExamSize: 40, // examen intermédiaire (2 blocs)
  examSize: 60, // grand examen (4 blocs)
  recallShare: 0.25, // part des questions d'un test qui reviennent sur les leçons d'avant
  reviewSize: 20,
  drillSize: 15,
  maxRetries: 2, // en leçon : nombre de fois qu'une question ratée revient dans la même série
  hideBlankTranslation: true, // phrases à trous : traduction cachée jusqu'à la réponse (elle donnerait le mot)

  // Rappels surprise (js/rappels.js) : QCM du niveau en cours, questions des 3 applis (data/rappels-<niveau>.json).
  // Passer à 'n3' à la main quand le N3 commence. rappelsKey : statistiques sur l'appareil, ne jamais changer.
  rappels: 'n4',
  rappelsKey: 'nv-rappels-v1',

  // Points clés du moteur : pas utilisés ici (pas de champ focus dans data/manifest.json). Valeurs de la grammaire, au cas où.
  focusEvery: 4, // points clés : une question surprise toutes les N questions (leçons, révisions)
  focusInTests: 3, // points clés : questions ajoutées à chaque test / examen (comptent dans la note)
  focusChallengeSize: 10, // points clés : longueur du défi éclair
};
