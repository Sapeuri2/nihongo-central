// Réglages propres à CETTE appli. Le reste de js/ et css/style.css est le moteur partagé
// (voir MOTEUR.md) : ne pas mettre ici de logique, seulement des valeurs.

export const CONFIG = {
  // Stockage : à changer pour chaque appli (elles partagent le domaine sapeuri2.github.io).
  // Ne jamais modifier une fois en ligne, sinon la progression est perdue.
  storageKey: 'ng-state-v1',
  syncKey: 'ng-sync',
  gistFile: 'nihongo-grammaire-progression.json',
  gistDescription: 'Progression nihongo-grammaire (ne pas supprimer)',
  tokenName: 'nihongo-grammaire',
  appId: 'grammaire', // nom de l'appli dans « Ma liste » (grammaire, vocabulaire, kanji)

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
  // Points clés (い/な, forme て) : plus de questions surprises dans les séries ni dans les tests depuis les rappels N4
  // (js/rappels.js). L'antisèche et le défi éclair restent accessibles depuis la bulle.
  focusEvery: 0, // points clés : une question surprise toutes les N questions (0 = jamais)
  focusInTests: 0, // points clés : questions ajoutées à chaque test / examen (0 = aucune)
  focusChallengeSize: 10, // points clés : longueur du défi éclair
  autoNext: 0, // ms : après une bonne réponse, passe seul à la question suivante (0 = désactivé)
  listeEnabled: true, // « Ma liste » : mots mis de côté, communs aux applis
  hideBlankTranslation: true, // phrases à trous : traduction cachée derrière « Voir la traduction » jusqu'à la réponse

  // Rappels surprise (js/rappels.js) : QCM du niveau en cours, questions des 3 applis (data/rappels-<niveau>.json).
  // Passer à 'n3' à la main quand le N3 commence. rappelsKey : statistiques sur l'appareil, ne jamais changer.
  rappels: 'n4',
  rappelsKey: 'ng-rappels-v1',
};
