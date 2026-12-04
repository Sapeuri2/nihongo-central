# Architecture

État au 2026-11-10, après la phase 2 (code centralisé dans ce dépôt, déployé par un outil). Mis à jour à chaque changement.

## Vue d'ensemble

Trois sites web statiques (HTML, CSS, JS en modules ES, aucune dépendance, aucun build), en français,
publiés par GitHub Pages depuis la branche `main` de chaque dépôt, utilisables hors ligne (service worker)
et installables sur le téléphone.

| Appli | Dépôt | Site | Couleur |
| --- | --- | --- | --- |
| Grammaire | `Sapeuri2/nihongo-grammaire` | https://sapeuri2.github.io/nihongo-grammaire/ | rouge `#b23a48` |
| Vocabulaire | `Sapeuri2/nihongo-vocabulaire` | https://sapeuri2.github.io/nihongo-vocabulaire/ | bleu `#2a5fa8` |
| Kanji | `Sapeuri2/nihongo-kanji` | https://sapeuri2.github.io/nihongo-kanji/ | vert `#2e7d5b` |
| Challenger | `Sapeuri2/nihongo-exo` | https://sapeuri2.github.io/nihongo-exo/ | violet `#6b3fb5` |
| Central | `Sapeuri2/nihongo-central` | (pas de site) | — |

**Les trois sites ont la même origine `sapeuri2.github.io`** : ils partagent le même `localStorage`
(et le même espace de caches). Chaque appli a donc des clés à elle, sauf « Ma liste », volontairement commune.

## Qui fait quoi

- **Agent central** (ce dépôt) : tout le code — moteur commun et code propre à chaque appli.
- **Instance Claude de chaque appli** : le contenu (leçons, exercices, mots, kanji, générateurs de contenu,
  `PROGRAMME.md`), et les données de progression propres à son contenu (identifiants stables).
- **L'utilisateur** transmet les messages entre les instances (copier-coller).

## Fichiers d'une appli

| Fichier | Rôle | Géré par |
| --- | --- | --- |
| `js/app.js` | Point d'entrée : routage `#/…`, clics, clavier, démarrage | central |
| `js/contexte.js` | État partagé : `ctx.C` (cours chargé), `ctx.session` (série en cours), `ctx.prevHash`, `ctx.render`, `go()` | central |
| `js/cours.js` | Chargement du cours : manifeste, blocs, leçons, tests, examens, points clés | central |
| `js/progression.js` | Étapes ouvertes ou faites, libellés, maîtrise des leçons, exercices à revoir | central |
| `js/tirage.js` | Hasard pondéré (ce qui a été raté revient plus), composition des tests et examens | central |
| `js/points-cles.js` | Questions des points clés (surprises, tests, défi éclair) | central |
| `js/seance.js` | Séries d'exercices : démarrage, réponses, suite automatique, fin, sauvegarde et reprise | central |
| `js/vues.js` | Vues HTML : accueil, mots, sections, leçon, question, retour, résultat, réglages | central |
| `js/ma-liste.js` | Ma liste côté interface : étoile, page `#/liste`, questions de révision | central |
| `js/bulle.js` | Bulle et antisèche des points clés | central |
| `js/rappels.js`, `js/rappels-banque.js`, `css/rappels.css` | Rappels surprise du niveau (⚡), chargés par `index.html` de la grammaire et du vocabulaire seulement ; questions lues dans `data/rappels-<niveau>.json` des 3 applis | central |
| `js/ui.js` | Pourcentage, barre de maîtrise, message bref | central |
| `js/state.js` | Progression (`localStorage`), répétition espacée (Leitner 0–5 : 0/1/3/7/16/35 j), fusion entre appareils, 🔥 | central |
| `js/sync.js` | Synchro via Gist GitHub (progression de l'appli + Ma liste) | central |
| `js/liste.js` | Ma liste : stockage commun, fusion, export Anki/JSON | central |
| `js/text.js` | `{漢字\|かんじ}` → furigana, `**gras**`, `==surligné==`, trou `＿` | central |
| `css/style.css` | Apparence commune | central |
| `sw.js` | Hors ligne : réseau d'abord, sinon cache `cache:/<appli>/:v1` (ne supprime que ses propres caches) | central |
| `tools/verifier.mjs` | Contrôle du contenu (lance `tools/verifier-appli.mjs` s'il existe) | central |
| `tools/test-parcours.mjs` | Tout le parcours dans Chromium au format téléphone (erreurs JS, débordements) | central |
| `js/config.js` | Clés de stockage + réglages pédagogiques (valeurs seulement) | central |
| `moteur-version.json` | Écrit par l'outil de déploiement : version + empreinte de chaque fichier géré | central (outil) |
| `css/theme.css`, `index.html`, `manifest.webmanifest`, `icons/` | Couleur, nom, icône | central |
| Grammaire, vocabulaire : `tools/test-parcours-init.js` | Coupe les rappels surprise pendant le test | central |
| `data/` | Le contenu | instance |
| Générateurs et contrôles du contenu | Grammaire : `tools/generer-*.mjs` ; vocabulaire : `tools/contenu/`, `tools/kanji.mjs`, `tools/verifier-appli.mjs` ; kanji : `tools/generer-kanji.mjs`, `tools/ordre-kanji.mjs`, `tools/verifier-appli.mjs` | instance |

La version déployée est écrite dans `moteur-version.json` de chaque appli (commit de nihongo-central).
Les trois applis ont toujours le même noyau.

### Dépendances entre modules (sans cycle)

Chaque module n'importe que ceux des lignes au-dessus de lui :

| Module | Importe (en plus de text, state, sync, liste, config) |
| --- | --- |
| `contexte`, `cours`, `ui` | — |
| `progression`, `tirage` | contexte |
| `points-cles` | contexte, progression, tirage |
| `seance` | contexte, progression, tirage, points-cles |
| `ma-liste` | contexte, tirage, seance, ui |
| `vues` | contexte, progression, tirage, points-cles, seance, ui, ma-liste |
| `bulle` | contexte, points-cles, vues |
| `app` | tous |

Pour ajouter une fonction : la mettre dans le module de son thème, l'exporter, l'importer là où elle sert ;
ne jamais créer de cycle d'imports (un module n'importe jamais un module plus bas dans ce tableau).

### Dépendances du code propre à une appli

`js/rappels.js` importe `CONFIG` (`rappels`, `rappelsKey`, `appId`) et `esc` de `js/text.js`, place le bouton ⚡ avant
`.top .gear`, réutilise les classes `.btn`, `.btn.primary`, `.choice`, `.fb`, `.blank`, et écoute `keydown` en capture.
Ces noms doivent rester stables (ou être changés en même temps dans `rappels.js`). `tools/verifier.mjs` importe
`verifierBanque` de `js/rappels-banque.js` (module sans page).

## Données à ne jamais casser

### localStorage (origine commune `sapeuri2.github.io`)

| Clé | Contenu | Appli |
| --- | --- | --- |
| `ng-state-v1`, `ng-state-v1:seance`, `ng-sync` | Progression, série en cours, clé GitHub + id du Gist | grammaire |
| `ng-rappels-v1` | Statistiques des rappels surprise (non synchronisées) | grammaire |
| `nv-state-v1`, `nv-state-v1:seance`, `nv-sync`, `nv-rappels-v1` | Idem + statistiques des rappels surprise (non synchronisées) ; `nv-memo-v1` (ancienne bulle) n'est plus que lu une fois | vocabulaire |
| `nk-state-v1`, `nk-state-v1:seance`, `nk-sync` | Idem | kanji |
| `nihongo-ma-liste-v1`, `nihongo-ma-liste-gist` | Ma liste, **commune aux trois applis** | toutes |

Préfixe réservé pour un futur site central : `nc-`.
Dans la progression (`state.js`) : `etoiles: { [leçon]: { on, t } }` (⭐, fusion : décision la plus récente, retraits datés)
et `settings.traduction` (bouton FR). Champs absents chez qui ne s'en est jamais servi.

### Gists (« secrets » : non listés, mais lisibles par qui connaît l'adresse)

`nihongo-grammaire-progression.json`, `nihongo-vocabulaire-progression.json`, `nihongo-kanji-progression.json`,
et `nihongo-ma-liste.json` (commun). Chaque Gist est retrouvé par le nom de son fichier.

### Identifiants (la progression y est rattachée)

- Grammaire : leçons `n5-NN`, exercices `n5-NN-eNN`, points clés `adj-…`, `forme-te-…`.
- Vocabulaire : leçons `v5-NN`, exercices `v5-NN-eNN`, tests `v5-b0N-tNN`, examens `v5-x0N-NN`.
- Kanji : blocs `k5-b0N`, `k4-b0N` ; leçons `k5-NN`, `k4-NN` ; exercices `<leçon>-<kanji ou mot>-<famille>`
  (renommer un mot publié change son identifiant).
- Tests et examens : `exam-<bloc>`, `mini-<bloc>` (déduits par le moteur).

### Formats de stockage

- Progression (`state.js`) : `{ v: 1, resetAt, lessons: {id: {done, best, t}}, tests: {id: {passed, best, attempts, t}},
  items: {id: {box, due, seen, ok, ko, t}}, settings: {furigana, bubble, t}, stats: {streak, best, t} }`.
  Fusion : validé le reste, meilleur score gardé, réponse la plus récente pour les items, `resetAt` efface ce qui est plus ancien.
- Ma liste (`liste.js`) : `{ v: 1, items: {id: {id, jp, kana, fr, app, src, at, log, base, stats}}, supprimes: {id: date} }`.
  Fusion : réunion des mots et des réponses, un mot retiré ne revient pas sauf s'il est rajouté après.

## Règles pour ne jamais casser la progression

1. **Lecture tolérante** : `state.js` et `liste.js` gardent les champs qu'ils ne connaissent pas (lecture et fusion ;
   si les deux côtés en ont, celui du Gist l'emporte). Une nouvelle donnée peut donc être ajoutée sans risque…
2. … **à condition** de lui donner sa propre règle de fusion dans la version qui l'introduit (ex. étoiles des leçons :
   réunion des deux appareils, avec une trace datée des retraits, comme `supprimes` dans Ma liste).
3. Ma liste est commune : le noyau est **toujours déployé dans les trois applis en même temps** (outil de déploiement).
4. Données illisibles sur l'appareil : mises de côté dans `<clé>:secours` au lieu d'être écrasées.
5. `sw.js` : tout fichier ajouté au code doit être ajouté à `CORE` (contrôlé par les tests et l'outil).
6. Un site central sur la même origine pourra **lire** les clés des applis, jamais les **écrire**. Préfixe réservé : `nc-`.
7. La clé GitHub (droit gist) est dans `localStorage`, lisible par toute page de l'origine : aucun script extérieur.

## Tests et déploiement

Dans nihongo-central :
- `node --test tests/*.test.mjs` : fusions de la progression et de Ma liste (comparées aux résultats de référence
  calculés avec 720473c, `tests/attendus/`), relecture au démarrage, champs inconnus, copie de secours,
  clés protégées (`tools/proteges.mjs`), cache hors ligne, imports et exports, dépendances de la bulle du vocabulaire.
- `node tests/instantanes.mjs <appli> <dossier central> <sortie.json>` : scénario fixe dans Chromium (heure et hasard
  figés) ; HTML de chaque écran + localStorage final. Deux versions du code qui se comportent pareil donnent le même
  fichier : à lancer avant et après tout changement censé être invisible (`git worktree add` pour l'ancienne version).
- `node tests/fonctions.mjs <appli>` : fonctions de l'interface dans Chromium (défilement, Leçon suivante, 📌, ⭐, FR,
  débordements à 412 et 360 px) ; lancé aussi par l'outil de déploiement.
- Contrôle des noms indéfinis : ESLint (`no-undef`, `no-unused-vars`) sur `noyau/js` et `applis/*/js` (hors dépôt).

Dans chaque appli : `node tools/verifier.mjs` et `node tools/test-parcours.mjs` (option `ETAPES=n`), format téléphone.
Durée du parcours complet : ~2 min 30 (grammaire, vocabulaire), ~13 min (kanji).

Déployer (depuis nihongo-central, les dépôts des applis clonés à côté) :
```sh
node tools/deployer.mjs --rapide                     # essai : copie, contrôles, tests courts, puis remise en état
node tools/deployer.mjs --pousser --message "Moteur {version} : …"   # tests complets, commit + push si tout est vert
```
L'outil refuse : un dépôt central non commité, un dépôt d'appli pas propre ou pas sur `main`, un fichier de code
modifié dans une appli depuis le dernier déploiement, une clé de stockage changée, un fichier manquant (cache, imports).

## Organisation

```
nihongo-central/
  noyau/            moteur commun (js/, css/style.css, sw.js, tools/verifier.mjs, tools/test-parcours.mjs, MOTEUR.md)
  applis/<appli>/   code propre : js/config.js, css/theme.css, index.html, manifeste, icônes ; vocabulaire : bulle
  tests/            tests du noyau + scénario de non-régression
  tools/            deployer.mjs, proteges.mjs
```

## Le Challenger (`nihongo-exo`)

Appli sans cours à elle, gérée entièrement par l'agent central (pas d'instance de contenu). Code : `applis/exo/`
(`deploiement.json` exclut les modules du cours ; tests : `tests/exo.test.mjs`, `tests/exo.mjs`).

- **Lit** (jamais n'écrit) le contenu des 3 applis (`../nihongo-<appli>/data/…`, même origine) et leur progression
  (`ng-`/`nv-`/`nk-state-v1`), plus Ma liste (commune, où il peut épingler un mot). Étoiler une leçon passe par un lien
  vers son appli (`#/lecon/<id>/etoiler`) : c'est l'appli elle-même qui écrit.
- **Séance** : cibles choisies sur place (leçons cochées dans `#/choisir` pour cette séance seulement, part fixe de
  grammaire, ⭐, 📌, autres leçons faites tirées au hasard pondéré, nouveautés = prochaines leçons de kanji
  et de vocabulaire du niveau + mots JLPT au choix de l'IA ; types de question : choix, saisie, trous, ordre) → un appel Gemini (stratégie + questions, JSON avec schéma)
  pendant que l'utilisateur commence par les questions à revoir → réponses vérifiées sur place (saisie : normalisation
  kana ; réponse libre différente = « à vérifier ») → un appel de bilan avec seulement les erreurs → carnet réécrit.
- **Données** : progression `nx-state-v1` (items = Leitner des questions, + `banque`, `carnet`, `bilans`, fusionnés par
  `fusionChamp`), série `nx-state-v1:seance`, Gist `nihongo-exo-progression.json`. Clé IA : `nx-ia` (sur l'appareil
  seulement, jamais synchronisée).
- **Sans IA** (pas de clé, quota, hors ligne) : exercices existants des 3 applis, bilan avec leurs explications.
- `exo-ia.js` : seul fichier qui parle à l'IA, au choix de l'utilisateur (`nx-ia.fournisseur`) :
  Gemini (`generativelanguage.googleapis.com/v1beta`, en-tête `x-goog-api-key`, `generationConfig.responseJsonSchema`,
  modèle Flash choisi via `models` list) ou Claude (`api.anthropic.com/v1/messages`, en-têtes `x-api-key`,
  `anthropic-version: 2026-10-21`, `anthropic-dangerous-direct-browser-access: true` — CORS vérifié ; `output_config`
  `{ effort: 'low', format: json_schema }` avec `schemaClaude` qui ferme chaque objet ; clé testée par `GET /v1/models`,
  sans dépense ; coût estimé par appel (`onCout` → champ synchronisé `credit`, `fusionCredit`), `MODELES_CLAUDE` = Sonnet 5.5 par défaut, Haiku 5.5, Opus 5.5).
