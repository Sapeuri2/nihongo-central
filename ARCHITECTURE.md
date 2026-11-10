# Architecture

État au 2026-11-10, après la phase 1 (applis détachées de la grammaire). Mis à jour à chaque changement.

## Vue d'ensemble

Trois sites web statiques (HTML, CSS, JS en modules ES, aucune dépendance, aucun build), en français,
publiés par GitHub Pages depuis la branche `main` de chaque dépôt, utilisables hors ligne (service worker)
et installables sur le téléphone.

| Appli | Dépôt | Site | Couleur |
| --- | --- | --- | --- |
| Grammaire | `Sapeuri2/nihongo-grammaire` | https://sapeuri2.github.io/nihongo-grammaire/ | rouge `#b23a48` |
| Vocabulaire | `Sapeuri2/nihongo-vocabulaire` | https://sapeuri2.github.io/nihongo-vocabulaire/ | bleu `#2a5fa8` |
| Kanji | `Sapeuri2/nihongo-kanji` | https://sapeuri2.github.io/nihongo-kanji/ | vert `#2e7d5b` |
| Central | `Sapeuri2/nihongo-central` | (pas de site pour l'instance) | — |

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
| `js/app.js` (~1140 lignes) | Tout le comportement : chargement du cours, étapes, tirage, séries, vues, routage `#/…`, bulle des points clés, Ma liste (vues + révision) | central |
| `js/state.js` | Progression (`localStorage`), répétition espacée (Leitner 0–5 : 0/1/3/7/16/35 j), fusion entre appareils, 🔥 | central |
| `js/sync.js` | Synchro via Gist GitHub (progression de l'appli + Ma liste) | central |
| `js/liste.js` | Ma liste : stockage commun, fusion, export Anki/JSON | central |
| `js/text.js` | `{漢字\|かんじ}` → furigana, `**gras**`, `==surligné==`, trou `＿` | central |
| `css/style.css` | Apparence commune | central |
| `sw.js` | Hors ligne : réseau d'abord, sinon cache `cache:/<appli>/:v1` (ne supprime que ses propres caches) | central |
| `tools/verifier.mjs` | Contrôle du contenu (lance `tools/verifier-appli.mjs` s'il existe) | central |
| `tools/test-parcours.mjs` | Tout le parcours dans Chromium au format téléphone (erreurs JS, débordements) | central |
| `js/config.js` | Clés de stockage + réglages pédagogiques (valeurs seulement) | central |
| `css/theme.css`, `index.html`, `manifest.webmanifest`, `icons/` | Couleur, nom, icône | central |
| Vocabulaire : `js/memo.js`, `css/memo.css` | Bulle い/な/て (antisèche, quiz, rappels surprise) | central |
| Vocabulaire : `tools/test-parcours-init.js` | Coupe les rappels surprise pendant le test | central |
| `data/` | Le contenu | instance |
| Générateurs et contrôles du contenu | Grammaire : `tools/generer-*.mjs` ; vocabulaire : `tools/contenu/`, `tools/kanji.mjs`, `tools/verifier-appli.mjs` ; kanji : `tools/generer-kanji.mjs`, `tools/ordre-kanji.mjs`, `tools/verifier-appli.mjs` | instance |

Version du moteur dans les trois applis : **720473c** (grammaire, 2026-11-04), identique octet pour octet,
plus la nouvelle version commune de `tools/test-parcours.mjs` (2026-11-10). Les fichiers du moteur ne sont plus
recopiés depuis la grammaire (`tools/maj-moteur.sh` supprimé).

### Dépendances du code propre à une appli

`js/memo.js` (vocabulaire) importe `esc` et `rich` de `js/text.js`, clique `.top .furi-toggle`, lit la classe
`body.nofuri`, réutilise les classes `.btn`, `.btn.primary`, `.choice`, `.fb`, et écoute `keydown` en capture.
Ces noms doivent rester stables (ou être changés en même temps dans `memo.js`).

## Données à ne jamais casser

### localStorage (origine commune `sapeuri2.github.io`)

| Clé | Contenu | Appli |
| --- | --- | --- |
| `ng-state-v1`, `ng-state-v1:seance`, `ng-sync` | Progression, série en cours, clé GitHub + id du Gist | grammaire |
| `nv-state-v1`, `nv-state-v1:seance`, `nv-sync`, `nv-memo-v1` | Idem + statistiques de la bulle (non synchronisées) | vocabulaire |
| `nk-state-v1`, `nk-state-v1:seance`, `nk-sync` | Idem | kanji |
| `nihongo-ma-liste-v1`, `nihongo-ma-liste-gist` | Ma liste, **commune aux trois applis** | toutes |

Préfixe réservé pour un futur site central : `nc-`.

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

## Risques connus (à traiter en phase 2)

1. `normalize` (progression) et `normItem` (Ma liste) **suppriment les champs inconnus**. Une ancienne version
   encore ouverte (onglet, téléphone) effacerait un nouveau champ puis le pousserait dans le Gist.
   → rendre la lecture tolérante aux champs inconnus **avant** d'ajouter des données.
2. Ma liste est commune : tout changement de son format doit être déployé **dans les trois applis en même temps**.
3. `sw.js` précharge une liste de fichiers (`CORE`) : un fichier manquant bloque l'installation du nouveau service worker.
4. Un site central sur la même origine pourra **lire** les clés des applis, mais ne doit jamais les **écrire**.
5. La clé GitHub (droit gist) est dans `localStorage`, lisible par toute page de l'origine : aucun script extérieur sur ces sites.

## Tests

- `node tools/verifier.mjs` : contenu.
- `node tools/test-parcours.mjs` (option `ETAPES=n`) : tout le parcours au format téléphone (Pixel 7), navigateur neuf.
  Durée : ~2 min 30 pour la grammaire et le vocabulaire, plus long pour les kanji.

## Organisation cible (phase 2, proposition en attente d'accord)

```
nihongo-central/
  noyau/          moteur commun, seule source de vérité
  applis/<appli>/ code propre à chaque appli
  tests/          tests du noyau (fusions, compatibilité des formats)
  tools/deployer.mjs   déploie noyau + code propre dans les trois dépôts, teste, pousse
```
