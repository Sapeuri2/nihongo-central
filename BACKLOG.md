# Backlog

Statuts : **fait** · **en cours** · **à valider** (plan proposé, attend l'accord) · **à préciser** (questions posées) · **proposé** (demande d'une instance, pas encore acceptée).
Applis : G = grammaire, V = vocabulaire, K = kanji, C = central.

## Phases

| # | Demande | Applis | Type | Statut |
| --- | --- | --- | --- | --- |
| P0 | État des lieux | G V K | — | fait (2026-11-10) |
| P1 | Détacher les applis de la grammaire : `tools/maj-moteur.sh` supprimé, `MOTEUR.md` et `README.md` à jour, `tools/test-parcours.mjs` dans les trois applis. Aucun changement de `js/`, `css/`, `sw.js`, `index.html`, `data/` | G V K | code | fait (2026-11-10) |
| P2.1 | Noyau et code propre aux applis dans nihongo-central, outil de déploiement (`tools/deployer.mjs`), tests ; déploiement à vide (seul `moteur-version.json` ajouté) | G V K C | code | fait (2026-11-10, moteur 38bdf5e) |
| P2.2 | Progression et Ma liste gardent les champs inconnus ; données illisibles mises de côté (`<clé>:secours`) | G V K | code | fait (2026-11-10, moteur 144c7bd) |
| P2.3 | `js/app.js` découpé en 11 modules, sans changement visible (scénario avant/après identique) | G V K | code | fait (2026-11-10, moteur d8b0b4c) |

## Demandes de l'utilisateur (prochaine étape : les préciser)

| # | Demande | Applis | Type | Statut | Questions |
| --- | --- | --- | --- | --- | --- |
| 1 | Traduire / être défié chaque jour avec une IA → devenu **le Challenger** (`nihongo-exo`, violet) : séances de 30 questions écrites par Gemini (clé de l'utilisateur, gratuite), ⭐ et 📌 en priorité, niveau en cours, 20 % de nouveautés JLPT, 1/3 de réponses tapées, bilan des erreurs à la fin, carnet, proposition d'étoiler, reprise après interruption, mode sans IA | C (+ lecture G V K) | code | fait (2026-11-11) ; 2026-11-12 : 35 questions, part fixe de grammaire à produire (⭐ G d'abord), 40 % à taper ; forme jamais nommée, questions à trous (min 3), toutes les leçons faites reviennent, « Je choisis mes leçons » ; Claude (Sonnet 5.5) au choix à côté de Gemini ; crédit Claude restant affiché (synchronisé) | Passer à Claude plus tard si besoin (fournisseur interchangeable) |
| 2 | Ma liste : vérifier dans les 3 applis ; 📌 pour un mot (≠ ⭐ leçon) | G V K | code | fait (2026-11-10, avec K-A2, K-A3, V-2) | Inclure les correctifs K-A2, K-A3, V-2 ? 📌 grisé = pas dans la liste ? |
| 3 | ⭐ sur une leçon (depuis la leçon ou un exercice raté), affichée, enlevée par moi seul | G V (K ?) | code | fait (2026-11-10, aussi au kanji) | Et le kanji ? Exercice de test lié à plusieurs leçons : laquelle ? Bouton « Réviser mes leçons ⭐ » ? |
| 4 | Liste des kanji vus, du plus récent au plus ancien, ouverte par une bulle | K | code + contenu | à préciser | « Vus » = leçon validée ? Bulle partagée avec « Mes kanji à revoir » (onglets) ? Champ `kanji` structuré par leçon à fournir par l'instance kanji |
| 5 | Révision du niveau en cours : kanji déjà validés du niveau le plus récent, 50 questions max | K | code | à préciser | Type de question ? Lesquels au-delà de 50 ? Compte dans les révisions ? |
| 6 | Cacher la traduction française dans le cours (bouton comme 漢) | G V K ? | code | fait (2026-11-10, exemples seulement ; colonne Sens visible) | Quels textes (exemples seulement, ou colonne « Sens ») ? Les 3 applis ? |
| 7 | Bouton « Leçon suivante » sur une leçon déjà faite | G V K | code | fait (2026-11-10) | Si l'étape suivante est un test ? Aussi sur l'écran de résultat ? |
| 8 | Export Anki du niveau en cours jusqu'à ma leçon | K (V ?) | code | à préciser | Leçon validée ou en cours ? Verso ? Emplacement du bouton ? Vocabulaire aussi ? |
| 9 | Défilement : leçon ouverte en haut ; retour à l'accueil à l'endroit cliqué | G V K | code | fait (2026-11-10) | Aussi avec le bouton retour du téléphone ? |
| 10 | Rappels surprise : plus de い/な/ます/て ; QCM sur **tout le N4** mêlant plusieurs notions (grammaire, vocabulaire, kanji avec furigana entre parenthèses), bloquant jusqu'à la bonne réponse, dans la grammaire et le vocabulaire ; ancienne bulle supprimée ; niveau changé à la main (N3) | G V (+ contenu K) | code + contenu | code prêt (2026-12-04, pas encore déployé) ; contenu : chaque instance écrit `data/rappels-n4.json` | — |

Ordre : 9, 7, 2, 3, 6 (faits), puis 4, 5, 8, puis 1.

## Demandes des instances (à confirmer par l'utilisateur)

| # | Demande | Applis | Type | Statut |
| --- | --- | --- | --- | --- |
| K-A1 | `maj-moteur.sh` s'écrase lui-même | K | code | fait (script supprimé en P1) |
| K-A2 | ☆ : utiliser le champ `star` de l'exercice (`null` = pas de ☆) | K (G V) | code | fait (2026-11-10) |
| K-A3 | Ma liste : lecture affichée deux fois avec les furigana | G V K | code | fait (2026-11-10) |
| K-B1 | Révisions par carte (`card`), `intervals`, carte fragile, `slowMs`, « Révisions du jour », `dailyReviewMax`, `reviewGate` | K (G V) | code | proposé — change le format de la progression : le plus risqué |
| K-B2 | Journal des réponses + page `#/stats` | K (G V) | code | proposé |
| K-B3 | `recallScope: 'level'` (rappels du niveau en cours) | K | code | proposé |
| K-B4 | Exercice `input` (saisie au clavier japonais) | K | code + contenu | proposé |
| K-B5 | Grille de 20 choix | K | code + contenu | proposé |
| K-B6 | Exercice `draw` (tracer le kanji, auto-évaluation) | K | code + contenu | proposé |
| K-B7 | `fullExam` (examen de fin de niveau complet) | K | code + contenu | proposé |
| V-1 | Tableau `words` sur téléphone : mots en kana coupés (`white-space: nowrap`, lecture non répétée si déjà en kana) | V | code | proposé |
| V-2 | ☆ depuis une phrase à trous : prendre lecture et sens dans `words` / `vocab` | V (G K) | code | fait (2026-11-10) |
| V-3 | La pastille de la bulle recouvre un peu les gros boutons du bas et les messages | V | code | proposé |

## Actions de l'utilisateur

| Action | Statut |
| --- | --- |
| Vocabulaire : mettre `main` comme branche par défaut sur GitHub, puis supprimer `ccr-e2a604b3-9okw8y` | à faire |
| Autoriser `sapeuri2.github.io` dans l'environnement Claude (vérifier les sites en ligne) | fait (2026-11-10) |
| Créer le dépôt `nihongo-exo` (public) et activer GitHub Pages sur `main` | fait (2026-11-11) |
| Créer une clé Gemini gratuite (aistudio.google.com) et la coller dans les réglages du Challenger, sur chaque appareil | à faire |
