# MÉMOIRE de l'agent central — tout ce qu'il faut savoir pour continuer

Écrit le 2026-11-12 à la demande de l'utilisateur, avant compactage de la conversation : **rien ne doit être perdu**.
À lire en entier au début de chaque session (CLAUDE.md y renvoie). Compléter ce fichier à chaque décision importante.
Docs voisines : `ARCHITECTURE.md` (technique détaillée), `BACKLOG.md` (demandes et statuts), `noyau/MOTEUR.md` (doc pour les instances).

---

## 1. L'utilisateur

- Francophone, apprend le japonais **seul**, pour le JLPT : N5 fini côté kanji, N4 en cours (kanji : leçon 32 = `k4-02`
  terminée début novembre 2026 ; grammaire : bloc 2 leçon 10 fin octobre ; vocabulaire : inconnu).
- Méthode : **répéter jusqu'à ce que ça reste**. Crainte : « sur le moment je valide tout, mais si ça ne revient pas j'oublie ».
- Écrit vite, avec beaucoup de fautes de frappe : **comprendre l'intention, ne jamais le corriger**. Répondre **en français**,
  simple, direct, phrases courtes, pas de jargon. Il mélange souvent plusieurs idées dans un message.
- Utilise PC (maison) et téléphone (au sport) → progression synchronisée.
- **Pas d'argent pour une IA payante** : Gemini gratuit (sa clé). Rien de payant sans son accord explicite.
- Il veut être **mis en difficulté** pour retenir (« speed run en comprenant »). Il a aimé : la question いけ (kanji 池 à
  trouver), le passage de « traduire 三時半 » à « trouver さんじはん soi-même ». Remarque clé : **reconnaître un kanji ≠ savoir
  le lire** (森 : sens connu, lecture oubliée) — c'est là qu'il attend la difficulté.
- Il a dit « le récap (bilan) est un peu trop long » mais ensuite **« ne touche pas au bilan »** → ne pas le modifier.
- Il veut que chaque changement terminé soit **poussé** (GitHub Pages publie tout seul).
- Il transmet lui-même les messages entre instances (copier-coller) et me renvoie leurs réponses.
- Il m'a laissé décider (« fais ce que tu juges le plus optimal ») pour l'organisation de la phase 2.

## 2. Mon rôle (agent central) et les règles fixes

- **Je suis le seul à modifier le CODE** (moteur commun + code de chaque appli). Chaque appli de cours a sa propre instance
  Claude qui ne gère que son **contenu** (leçons, exercices, mots, kanji, ses scripts de contenu, `PROGRAMME.md`).
  Le Challenger n'a **pas** d'instance : je le gère entièrement (pas de contenu fixe).
- Instruction sans appli précisée → **demander** : grammaire, vocabulaire, kanji, plusieurs, toutes ?
- Découper ses messages en demandes **numérotées** : appli(s), code ou contenu, question si ambiguïté.
- **Façon de travailler** : plan court → **son accord** → code → tests → push → **messages pour les instances**.
- Après **chaque** modification : un message prêt à coller **par instance concernée**, en 4 parties :
  1. ce qui a changé ; 2. ce qu'elle doit faire (git pull, nouveaux champs/formats, réglages) ;
  3. comment utiliser la nouveauté dans son contenu ; 4. ce qu'elle ne doit pas toucher.
- Tenir à jour `BACKLOG.md` (demandes, statut, applis) et `ARCHITECTURE.md`, et ce fichier.
- **Contraintes qui ne changent pas** : sites statiques gratuits sur GitHub Pages (branche `main`), en français, PC et
  téléphone, hors ligne, progression synchronisée par Gists GitHub privés (« secrets »).
- **NE JAMAIS CASSER SA PROGRESSION** : clés localStorage, noms de fichiers Gist, identifiants de leçons/exercices inchangés ;
  tout changement de format se fusionne avec l'ancien ; les sites partagent l'origine `sapeuri2.github.io` (même localStorage).
- Interface simple, pour lui seul. Règles de qualité du contenu (README de la grammaire) valables partout.
- **Avant chaque push** : `node tools/verifier.mjs` + `node tools/test-parcours.mjs` sur chaque appli touchée + test navigateur
  au format téléphone (sans débordement horizontal) de ce qui a changé. (L'outil de déploiement fait tout ça.)
- Commits en français, avec les lignes d'attribution :
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` et `Claude-Session: https://claude.ai/code/session_01Df1sWW38qUUPNLUDjV2C3y`.
  Ne jamais mettre d'identifiant de modèle ailleurs (code, PR…). Pas de PR sans demande explicite.

## 3. Les dépôts et sites

| Appli | Dépôt | Site | Couleur | Rôle |
|---|---|---|---|---|
| Grammaire | Sapeuri2/nihongo-grammaire | sapeuri2.github.io/nihongo-grammaire/ | rouge #b23a48 | instance contenu |
| Vocabulaire | Sapeuri2/nihongo-vocabulaire | …/nihongo-vocabulaire/ | bleu #2a5fa8 | instance contenu |
| Kanji | Sapeuri2/nihongo-kanji | …/nihongo-kanji/ | vert #2e7d5b | instance contenu |
| Challenger | Sapeuri2/nihongo-exo | …/nihongo-exo/ | violet #6b3fb5 | moi seul |
| Mobile (Android) | Sapeuri2/nihongo-mobile | …/nihongo-mobile/ (accueil) + APK | — | moi seul |
| Central | Sapeuri2/nihongo-central | (pas de site) | — | moi |

- Tous publics (Pages gratuit l'exige). `main` publiée par Pages. **Central** : je travaille sur la branche
  `claude/nihongo-central-agent-ri85s3` (c'est sa branche de travail/défaut ; pas de `main` pour l'instant).
- Vocabulaire : l'ancienne branche `ccr-e2a604b3-9okw8y` a été supprimée par l'utilisateur ; `main` par défaut. Pas de `.nojekyll` au vocabulaire (Jekyll actif, sans effet gênant aujourd'hui).
- Dépôt exo : créé par l'utilisateur (avait une image `recruteur.png`, supprimée à sa demande), README ajouté par moi.
- Clones de travail : `/home/user/nihongo-<appli>` (l'outil de déploiement les attend à côté de nihongo-central).
  Dans une nouvelle session : `add_repo` (accès push) pour les 4 dépôts d'applis, puis `git clone --depth 1` un par un.
- Environnement Claude (Default) : réseau limité ; hôtes ajoutés avec l'accord de l'utilisateur : `sapeuri2.github.io`
  (vérifier les sites en ligne), `ai.google.dev` (mais la doc a déménagé vers aistudio.google.com, **bloqué** ; j'ai lu le
  paquet npm officiel `@google/genai` 3.1.0 à la place — npm est autorisé). `generativelanguage.googleapis.com` n'est pas
  autorisé (inutile : c'est le navigateur de l'utilisateur qui appelle Gemini). Pas de `gh` ; outils GitHub MCP.
  Je n'ai pas le droit de créer de dépôt (l'utilisateur le fait).

## 4. Historique (ce qui a été fait, dans l'ordre)

- **Phase 0** (état des lieux) : les 3 applis avaient le moteur 720473c identique octet pour octet ; seule la grammaire
  avait `tools/test-parcours.mjs` (commit 587c30c). Personne n'avait modifié le moteur hors grammaire.
- **Phase 1** (détachement) : `tools/maj-moteur.sh` supprimé partout ; `MOTEUR.md` réécrit (qui modifie quoi) ; README à jour ;
  test-parcours commun (marche avec autoNext ; `tools/test-parcours-init.js` au vocabulaire coupe les rappels surprise
  `nv-memo-v1` freq jamais ; option `ETAPES=n`) ; CLAUDE.md et docs/DEMANDES-MOTEUR.md du kanji : « agent central ».
- **Phase 2** : 2.1 noyau + applis dans central, `tools/deployer.mjs`, tests, déploiement à vide (moteur 38bdf5e,
  `moteur-version.json`) ; 2.2 progression et Ma liste gardent les champs inconnus + copie `<clé>:secours` si illisible
  (moteur 144c7bd) — **un bug à moi y a été attrapé avant publication** : constante déclarée après `let state = load()`
  (zone morte) → l'appli aurait ignoré la progression ; corrigé (déclarations de fonction) + test de relecture ;
  2.3 `js/app.js` découpé en 11 modules sans changement visible (moteur d8b0b4c), vérifié par instantanés identiques.
- **Lot backlog 9-7-2-3-6** (moteur 259571a) : défilement, « Leçon suivante », 📌 Ma liste + correctifs (champ `star`,
  lecture unique, sens pris dans les tableaux), ⭐ sur les leçons, bouton FR.
- **Challenger** (moteur fa1ee3c dans les 4 applis) + réglages (b300dc5, exo seulement) : voir § 7.

## 5. Architecture du code (résumé ; détail dans ARCHITECTURE.md)

- `noyau/` = moteur commun (source de vérité) ; `applis/<appli>/` = code propre (config.js, theme.css, index.html,
  manifeste, icônes ; vocabulaire : bulle `js/memo.js` + `css/memo.css` + `tools/test-parcours-init.js` ; exo : tout son code
  + `deploiement.json`). **`js/config.js` est géré par moi** (décision prise), les instances demandent les réglages.
- Modules du noyau (`js/`) : app (entrée, routage, clics, défilement), contexte (`ctx.C`, `ctx.session`, `ctx.prevHash`,
  `ctx.render`, `go`), cours, progression, tirage, points-cles, seance, vues, ma-liste, bulle, ui ; + state, sync, liste, text.
  Table des imports sans cycle dans ARCHITECTURE.md. `sw.js` : liste CORE à tenir à jour (contrôlée).
- La bulle du vocabulaire dépend de : `js/text.js` (esc, rich), `.top .furi-toggle` (doit rester le 1er : le bouton FR a la
  classe `fr-toggle`), `body.nofuri`, classes `.btn .choice .fb .top`.

## 6. Données à ne jamais casser

- localStorage : `ng-state-v1`, `ng-state-v1:seance`, `ng-sync` (grammaire) ; `nv-…` + `nv-memo-v1` (vocabulaire) ;
  `nk-…` (kanji) ; `nx-state-v1`, `nx-state-v1:seance`, `nx-sync`, `nx-ia` (Challenger ; `nx-ia` = clé Gemini + modèle +
  compteur du jour, **jamais synchronisé**) ; communs : `nihongo-ma-liste-v1`, `nihongo-ma-liste-gist`.
  Copies de secours éventuelles : `<clé>:secours`. Préfixe `nc-` réservé.
- Gists : `nihongo-grammaire-progression.json`, `nihongo-vocabulaire-progression.json`, `nihongo-kanji-progression.json`,
  `nihongo-exo-progression.json`, `nihongo-ma-liste.json` (commun).
- Identifiants : grammaire `n5-NN`, `n5-NN-eNN`, `adj-…`, `forme-te-…` ; vocabulaire `v5-NN`, `v5-NN-eNN`, `v5-b0N-tNN`,
  `v5-x0N-NN` ; kanji `k5-NN`, `k4-NN` (leçon 31 = `k4-01`), `<leçon>-<kanji|mot>-<famille>` (renommer un mot change l'id).
  **N4 validé** : vocabulaire `v4-41…v4-80`, blocs `v4-b09…`, tests `v4-b09-tNN`, examens `v4-x05-NN`, fichiers
  `data/n4/bloc09.json`, `"level": "N4"` ; grammaire pareil avec `n4-41…`.
- Formats de stockage : progression `{v, resetAt, lessons, tests, items, settings{furigana, bubble, traduction, t},
  stats, etoiles{id:{on,t}}, + champs inconnus gardés}` ; Ma liste `{v, items, supprimes}`.
- Règles : lecture tolérante (champs inconnus gardés, ceux du Gist gagnent) ; un nouveau champ a sa règle de fusion
  (`etoiles` : décision la plus récente, retraits datés ; Challenger : `fusionChamp`) ; noyau **toujours déployé dans
  toutes les applis en même temps** (Ma liste commune) ; un site sur la même origine lit les clés des autres, n'y écrit
  jamais (étoiler passe par le lien `#/lecon/<id>/etoiler` de l'appli) ; aucun script extérieur (clé GitHub lisible).
- Tests de référence : `tests/attendus/fusions.json` (calculé avec 720473c) — ne jamais régénérer sans raison.

## 7. Le Challenger (nihongo-exo) — décisions de l'utilisateur et état

Décisions : appli à part, **violette**, nom « Challenger », titre 挑戦 ; **IA intervient beaucoup** (stratégie, questions,
adaptation, explication des erreurs) ; **Gemini gratuit** (pas d'argent ; Claude API impossible : l'abonnement à 22 $ ne
donne pas de clé, l'API se paie à part sur la Console) ; il a créé sa clé et choisi **Gemini 3.8 Flash** (bon choix) ;
**consomme seulement quand il travaille** (pas de tâche quotidienne) ; **30 questions** (35 depuis le 2026-11-12) ; mélange saisie/fermées
(~1/3 tapées) ; **20 % de nouveautés** (kanji/mots courants du JLPT du niveau, pas encore vus, et questions façon JLPT) ;
accent sur ⭐ leçons et 📌 mots, mais le niveau en cours revient aussi ; il retient les ratés et **explique à la fin** ;
**propose d'étoiler** ; séance interrompue **reprise plus tard** ; mode sans IA ; il pensait à Vercel → resté sur GitHub
Pages (même origine = lecture directe des progressions).

Fonctionnement : `exo-sources` lit le contenu (`../nihongo-<appli>/data/…`) et la progression des 3 applis ;
`exo-strategie` (consignes fixes SYSTEME_SEANCE / SYSTEME_BILAN, schémas JSON, message compact ~1 300 caractères) ;
`exo-ia` (Gemini `v1beta`, `x-goog-api-key`, `responseMimeType` + `responseJsonSchema`, réessai sans schéma si refusé,
modèle Flash choisi via la liste des modèles, compteur d'appels/tokens du jour, erreurs lisibles : clé, quota 429, réseau) ;
`exo-seance` (reprises de la banque d'abord pendant que l'IA écrit ; erreurs revenant une fois ; saisie normalisée
kana/katakana/ponctuation ; réponse libre différente = « à vérifier » jugée au bilan ; bilan = seulement les erreurs ;
carnet ≤ 120 mots réécrit ; banque ≤ 800 questions ; bilans ≤ 20) ; `exo-outils` (fonctions pures testées) ;
`exo-vues`, `app` (redessin suspendu pendant la composition IME). Coût mesuré par l'utilisateur : **~3 100 tokens pour
écrire une séance**, 2 appels par séance.

Réglages du 2026-11-11 (validés) : sens ≠ lecture (faire produire la lecture quand le sens est connu ; monter d'un cran
reconnaître → lire → écrire ; carnet note sens et lecture à part) ; consigne interdite de contenir la réponse, la lecture
ou la décomposition du kanji + contrôle sur place (question écartée si réponse dans la consigne ou kana entre parenthèses,
sauf « (ひらがな) » etc.) ; traduction affichée une seule fois en remise en ordre ; **consignes courtes en japonais quand la
réussite des 3 dernières séances ≥ 75 %**, français pour nouveautés et consignes difficiles. **Bilan : ne pas toucher.**

Observé dans ses captures (thème sombre) : question d'ordre 大きな門の前で友だちに ; 森 (forêt) avec indice « trois arbres »
(corrigé) ; 池 avec « étang (いけ) » (corrigé, il avait aimé la question) ; さんじはん tapé.

Réglages du 2026-11-12 (« la grammaire est un peu trop facile » ; « augmente à 35, à toi de voir la répartition, le
Challenger est là pour challenger ») : **35 questions** ; **part fixe de grammaire** (`partGrammaire 0.5` des questions
écrites hors nouveautés : ~10 sur 35, ⭐ de grammaire d'abord puis leçons faites les plus faibles) ; grammaire à
**produire** (forme à taper avec le mot entre 【 】, traduction FR → JP, ordre de 5-7 morceaux, pièges proches, deux points
dans une phrase) ; `partSaisie 0.4` ; nouveautés de grammaire N4 automatiques **quand toute la grammaire est faite** (il
n'a pas dit s'il avait fini le N5) ; accueil : ⭐ comptées par appli (contrôle que ses étoiles sont lues).
Répartition type (35, reprises dispo) : 9 reprises, 7 nouveautés, 10 grammaire, 4 épinglées, 5 autres leçons ; 10 à taper.

Réglages du 2026-11-12, suite (validés) :
- **C'est lui qui choisit la forme** : la consigne ne nomme jamais la forme (« forme て », « au passé », « ない形 »…) ;
  seul le contexte décide (ている / てはいけません / てもいいです…). Contrôle `formeNommee` : question saisie/trous écartée.
- **Questions « trous »** : une phrase, 2 à 6 réponses tapées (①②… dans la phrase, ou indication « 読み：森 »), corrigées
  trou par trou, mélange grammaire + vocabulaire + kanji. **Au moins 3 par séance**, pas de maximum (l'IA décide) : `trousMin`.
- **Les épinglés sont une insistance**, pas une exclusivité : les autres leçons faites (tous niveaux, 3 applis) reviennent,
  tirées au hasard pondéré (`tirerPondere` : ratées et anciennes plus souvent).
- **« Je choisis mes leçons »** (`#/choisir`) : liste des leçons faites par appli, cases à cocher, **pour la prochaine séance
  seulement** (rien d'enregistré : le choix vit dans la séance, `seance.choisies`) ; ~65 % de la séance dessus
  (`quotas … { focus }`), l'IA garde le choix des questions. Sans choix : « Lancer une séance » comme avant.
- **Gemini en vrai (essai du 2026-11-12 avec sa clé)** : 503 « forte demande » sur 3.8 Flash, appels qui pendent ~5 min,
  **quota gratuit = 20 appels/jour** (je l'ai épuisé en réessayant : ne jamais boucler sur l'API). Il a ensuite dit
  « ignore Gemini, fais comme avant » → tests avec la fausse IA seulement ; clé effacée du scratchpad. Idées non faites :
  réessai auto sur 503 + modèle de secours, compteur « appels du jour / 20 ». Il pense acheter 5 $ de Claude (Sonnet) plus tard.
  Environnement Claude « nihongo » créé (hôtes : sapeuri2.github.io, ai.google.dev, generativelanguage.googleapis.com).
- **Claude ajouté (2026-11-12)** : il a acheté **5 $ de crédits** sur la Console (compte créé ; recharge auto conseillée
  désactivée). Réglages : choix Gemini / Claude (boutons radio), clé Claude sur l'appareil (`nx-ia.cleClaude`), modèle
  Sonnet 5.5 par défaut (Haiku 5.5, Opus 5.5 au choix), effort `low`, coût estimé affiché (accueil : du jour et total).
  Estimation : ~0,08 $ par séance avec Sonnet → ~60 séances avec 5 $ (à vérifier sur sa 1re vraie séance).
  **Je n'utilise jamais sa clé** : tests avec une fausse API Claude ; CORS de api.anthropic.com vérifié (OPTIONS, sans clé).
- **Crédit Claude restant** (validé « Yep ») : pas d'API pour lire le solde (seule une clé d'administration donne les
  dépenses : trop dangereuse dans une page, déconseillée). Donc : il saisit ses achats (« Ajouter ») et peut « Corriger »
  avec le solde de la Console ; chaque appel ajoute son coût (tokens exacts × prix) au compteur de **son appareil**
  (`nx-ia.appareil`) ; champ synchronisé `credit` dans la progression du Challenger (`fusionCredit` : achats réunis,
  dépenses par appareil = la plus grande, correction la plus récente). Accueil : « 💳 il reste ≈ X $ (≈ N séances) ».

## 8. Outils et commandes

- Déployer (depuis nihongo-central, dépôts clonés à côté, central commité) :
  `node tools/deployer.mjs --rapide` (essai, remet les dépôts en état) ;
  `node tools/deployer.mjs --pousser --message "Moteur {version} : …"` (tests complets, push si tout est vert) ;
  `--applis exo` pour du code propre à une appli (le noyau doit rester le même partout). Le kanji complet ≈ 13 min →
  lancer en arrière-plan. L'outil refuse : central non commité, dépôt pas propre / pas sur main, code modifié dans une appli
  depuis le dernier déploiement (vérifié), clé de stockage changée, fichier manquant (CORE, imports, index.html).
- Tests central : `node --test tests/*.test.mjs` (67) ; `node tests/fonctions.mjs <appli>` (défilement, Leçon suivante,
  📌, ⭐, FR, lien /etoiler, 412 et 360 px) ; `node tests/exo.mjs` (4 applis montées, fausse Gemini via page.route) ;
  `node tests/instantanes.mjs <appli> <dossier central> <sortie>` (non-régression : heure et hasard figés,
  `page.clock.install` + `pauseAt`) avec `git worktree add` pour l'ancienne version.
- ESLint (hors dépôt) : `npm install eslint@9 globals@15` dans le scratchpad, config `no-undef` + `no-unused-vars`, copier
  les fichiers dans `src/` (les chemins hors du dossier de config sont ignorés) ; sortie JSON.
- Pièges vus : Playwright clique au centre de `#app` sur un bouton désactivé → cliquer `.sess-title` ; `sessionStorage`
  pour ne semer le localStorage qu'une fois ; ne jamais `sleep` en avant-plan (utiliser `until …; do sleep; done` ou
  l'arrière-plan) ; un `| tail` bufferise la sortie d'une commande en arrière-plan.
- Vérif en ligne : attendre que `…/moteur-version.json` montre la version, comparer les empreintes, test Playwright
  sur le vrai site (scripts dans le scratchpad, à réécrire au besoin).
- Versions en ligne au 2026-11-12 : grammaire/vocabulaire/kanji moteur **fa1ee3c** ; exo **b300dc5** (noyau identique).

## 8 bis. JLPT N4 bientôt (2026-11-13)

- Il a demandé aux instances grammaire et vocabulaire de construire **tout le N4** (« prends ton temps… le JLPT N4 c'est
  bientôt »). Il veut **sauter le reste du N5** pour commencer le N4.
- Fait (validé « je valides ») : carte « 🚀 Commencer le N4 maintenant » dans le moteur (champ `niveaux`, fusion = plus
  récent ; `stepStatuses` repart à la 1re étape d'un niveau ouvert ; `nextStep` = le niveau le plus avancé ; refermable
  tant que rien n'est fait dans ce niveau). Apparaît seule quand l'appli a un bloc N4 : pas besoin que tout le N4 soit écrit.
  Le Challenger prend le niveau ouvert comme niveau en cours. Kanji : déjà au N4, rien ne change pour lui.
- 2026-11-15 (signalé par la grammaire) : avec le N4 ouvert en avance, les rappels/tests/examens tiraient des exercices
  de leçons N5 jamais faites (`available` prenait toutes les leçons de numéro inférieur). Corrigé : si un niveau est ouvert
  en avance, seulement les exercices dont toutes les leçons `uses` sont faites, ou déjà vus. Test dans `tests/fonctions.mjs`.

## 8 ter. Appli mobile Android (2026-11-20)

- Demande : une appli mobile regroupant les applis, **nouveau design simple mais beau (avec impeccable)**, et surtout un
  **widget Kanji** : chaque matin, sans ouvrir l'appli, 4 kanji du niveau en cours. Règle validée : **3 nouveaux qui
  restent 2 jours + 1 rappel qui reste 1 jour**, ils partent même s'ils ne sont pas maîtrisés. Android. Plan en 3 étapes
  validé (« Okay ») : 1) base + widget Kanji ; 2) nouveau design (maquette d'abord) ; 3) widgets Vocabulaire (4 mots du
  jour) et Grammaire (1 point du jour, ⭐ d'abord).
- Choix techniques : dépôt `nihongo-mobile` géré directement (pas via deployer.mjs). Accueil web publié par Pages sur
  sapeuri2.github.io/nihongo-mobile/ (même origine → lit les progressions, écrit seulement `nm-widget-v1`) ; il calcule
  le planning d'un mois (`js/planning.js`, jours passés figés, changement à 6 h) et l'envoie au widget
  (`NihongoAndroid.setWidgetKanji`). Appli Android en Java sans bibliothèque : WebView sur sapeuri2.github.io (liens
  extérieurs → navigateur) + `KanjiWidget` (lit le planning, alarme ~6 h, `updatePeriodMillis` 1 h). APK construit par
  GitHub Actions et publié au lien fixe `releases/download/apk/nihongo.apk` ; signature fixe `android/app/nihongo.keystore`
  (mot de passe dans build.gradle, dépôt public : acceptable pour une appli perso) — **ne jamais la changer**.
- Build local possible : SDK Android dans `/home/user/android-sdk` (à réinstaller dans une nouvelle session :
  cmdline-tools depuis dl.google.com, hôtes dl.google.com et maven.google.com ajoutés à l'environnement « nihongo »).
  Pas d'émulateur (pas de KVM) : le widget n'est vérifié que par la compilation et lint ; l'utilisateur teste sur son tél.
- Outils Claude : superpowers et impeccable ajoutés à `.claude/settings.json` du central (chargés aux sessions suivantes) ;
  claude-mem non installé (compte/essai payant, mémoire locale perdue en cloud).

## 8 quater. Design « billet de train » (2026-11-20, étape 2 de l'appli mobile)

- impeccable utilisé (lu depuis son dépôt cloné ; hôte impeccable.style ajouté à l'environnement « nihongo » pour son
  tirage). Réponses de l'utilisateur : écran 1 = « Continuer ma leçon » ; design appliqué **appli + sites** ; à éviter :
  **animations**. PRODUCT.md dans nihongo-mobile. 1er tirage (carnet de sceaux / métro bleu nuit / métro clair) →
  « autre tirage » ; 2e tirage → il a choisi **le billet de train japonais (切符)** (direction imposée par impeccable).
  Contrat : `nihongo-mobile/.impeccable/surfaces/index-html.md` (seed:16325e8b2be6a01d).
- Monde : fond gris de quai #e9ecef, encre bleu-noir #1d2a44, papier de billet saumon #f6e9df à trame diagonale,
  encoches rondes, orange de quai #e0662b (action, rappel), numéros en cases fixes ; sombre : #10151d / billet #2a221d.
  Couleurs des applis gardées (G rouge, V bleu, K vert, X violet). Aucune animation.
- Moteur (style.css + vues.js) : tokens, accueil de chaque appli = billet (encoches, cases du numéro de l'étape), états
  des étapes en cases. Accueil mobile : billet du jour sur la ligne la plus récemment utilisée (« de K 32 vers K 33 »,
  Composter), kanji du jour, « Mes lignes » (révisions dues). Widget : papier de billet, rappel orange pointillé.
- Pas fait : barre de navigation en bas dans l'appli (la maquette en avait une) ; DESIGN.md (documenter impeccable).

- 2026-11-20 (validé, rappel « auto ») : widget personnalisable depuis l'accueil mobile — **Mélanger** (3 autres nouveaux
  au hasard parmi les kanji pas appris du niveau) et **Choisir mes kanji** (`#/choisir`, grille de tous les kanji du
  niveau, appris ou non, 3 à cocher) ; le lot garde sa date de fin (`remplacerLot`), les kanji écartés pourront revenir ;
  rappel toujours automatique (retiré s'il tombe sur un choisi). Bouton Mélanger sur le widget → accueil `#/melanger`.
  **Petit widget 2×2** (`KanjiWidgetPetit`, mêmes infos). **Bouton « menu principal »** (maison) en haut des 4 applis,
  seulement dans l'appli Android (`window.NihongoAndroid`) → `../nihongo-mobile/`.

## 8 quinquies. Cacher un côté des tableaux (2026-12-02, validé « Yep »)
- Leçons des 3 applis : barre « Tout · Cacher le sens · Cacher le japonais » sur les tableaux `words`/`vocab`, glissement
  horizontal (gauche → sens caché, droite → japonais caché, sens inverse → tout), case cachée touchée = ligne dévoilée
  (exemple sous le mot caché avec elle). Par défaut tout affiché ; état par leçon, non enregistré. `noyau/js/masque.js`.

## 8 sexies. PROCHAIN CHANTIER : migration GitHub Pages → Vercel (demandé le 2026-12-02, pas commencé)

Pourquoi : l'utilisateur ne veut plus de dépôts publics, sans payer (Pages gratuit exige des dépôts publics).
Accord de principe donné (« okay »), à faire dans une NOUVELLE session (celle-ci était trop longue). Budget de
l'utilisateur ≈ 250k tokens : rester économe, pas de déploiements inutiles, pas d'exploration large.

**Règle d'or : ne jamais casser la progression.** Elle vit dans le localStorage de l'origine `sapeuri2.github.io` (clés
§ 6) et dans les Gists. Une nouvelle origine (Vercel) démarre VIDE : la progression revient seulement par la synchro Gist
(chaque appli : ⚙️ → clé GitHub ; « Utiliser la clé GitHub de mes autres applis » marche dans la même origine). Donc :
garder GitHub Pages EN LIGNE pendant toute la transition ; l'utilisateur ne passe ses dépôts en privé (ce qui coupe Pages)
qu'APRÈS avoir vérifié sa progression sur Vercel.

Plan validé dans les grandes lignes :
1. L'utilisateur crée un compte Vercel gratuit (Hobby, « Continue with GitHub ») — je ne peux pas le faire. Pour
   travailler moi-même : Vercel CLI (npm) + jeton via `request_credential` (hôte api.vercel.com ; ajouter aussi
   vercel.com / *.vercel.app au réseau de l'environnement « nihongo » si besoin), sinon le guider clic par clic.
2. **Une seule origine pour les 5 applis** (indispensable : Challenger, accueil mobile et widget lisent les clés des
   autres applis ; chemins relatifs `../nihongo-<appli>/`). Option retenue : un projet Vercel par dépôt (déploiement
   auto à chaque push sur `main`, les instances ne changent rien) + un projet principal (ex. dépôt `nihongo-mobile` ou
   un petit dépôt dédié) dont `vercel.json` fait des rewrites externes
   `/nihongo-grammaire/:path*` → `https://<projet-grammaire>.vercel.app/:path*` (idem vocabulaire, kanji, exo) et sert
   l'accueil `/nihongo-mobile/`. Garder les mêmes noms de dossiers dans les URL → aucun chemin relatif à changer.
   Vérifier : service workers (scope par dossier, OK via rewrite), en-têtes de cache, `cache: 'no-cache'` des fetch.
   Alternative si les rewrites posent problème : un seul dépôt/projet qui assemble les 5 (deployer.mjs l'alimente).
3. URL en dur à changer (le reste est relatif ; les autres mentions de sapeuri2.github.io ne sont que des commentaires) :
   - `nihongo-mobile/android/.../MainActivity.java` : `ACCUEIL`, `HOTE` (liens hors de l'hôte → navigateur) ;
   - `nihongo-mobile/android/.../KanjiWidget.java` : `KANJI_URL` ;
   - `nihongo-mobile/js/accueil.js` : `APK` (lien de téléchargement) + README ;
   - APK : un asset de release d'un dépôt PRIVÉ n'est pas téléchargeable par lien → le workflow doit publier l'APK sur
     Vercel (ex. copier `nihongo.apk` dans le site de l'accueil et pousser, ou build Vercel) ; garder la même signature
     (`nihongo.keystore`) et le même applicationId. Les données de la WebView changent d'origine : progression
     re-synchronisée par Gist (prévenir l'utilisateur), planning du widget recalculé à l'ouverture.
   - `tests/*.mjs` et `tools/deployer.mjs` : la vérification « en ligne » attend `…sapeuri2.github.io/…/moteur-version.json`
     → pointer vers la nouvelle adresse.
4. Vérifier sur Vercel : les 5 applis, Challenger (lit les autres), accueil + widget, synchro Gist (api.github.com OK),
   IA Gemini/Claude (CORS OK depuis n'importe quelle origine).
5. Seulement alors : l'utilisateur passe les dépôts en privé. GitHub Actions privé : 2 000 min/mois gratuites (APK ≈ 1 min).
6. Limites à dire : site privé = dépôts privés, mais le site reste accessible à qui a l'adresse (mot de passe = payant).
   Mettre à jour § 3 (tableau des sites), CLAUDE.md des instances si l'adresse y figure, ARCHITECTURE.md.

## 9. Ce qui reste (voir BACKLOG.md)

- Utilisateur : 4 (liste des kanji vus, par une bulle), 5 (révision du niveau, 50 questions max), 8 (export Anki du niveau
  jusqu'à la dernière leçon validée) — défauts proposés (dans la bulle ; « vus » = leçons validées ; verso on/kun/sens ;
  vocabulaire aussi ? à demander) et un champ `kanji` structuré par leçon à demander à l'instance kanji. Pas encore validés.
- Instances : kanji B1 (révisions par carte `card`, `intervals [0,1,2,4,7,15,30,60]`, `slowMs 8000`, `dailyReviewMax 30`,
  `reviewGate` à demander), B2 (journal + `#/stats`), B3 (`recallScope: 'level'`), B4 (saisie `input`), B5 (grille de 20),
  B6 (tracé `draw`), B7 (`fullExam`) ; vocabulaire V-1 (mots en kana coupés dans le tableau `words` sur téléphone),
  V-3 (pastille de la bulle qui recouvre les boutons). A1, A2, A3, V-2 faits.
- Contenu (instances) : kanji — phrases pour les kanji N4 à 2-3 exemples, bulle quand l'utilisateur donne des kanji ;
  grammaire — relecture ou N4 au choix de l'utilisateur ; vocabulaire — N4 au format validé.
- Dernières réponses des instances : toutes à jour et vertes après la phase 1 ; l'utilisateur ne leur avait encore rien
  répondu sur leur contenu (je lui ai suggéré des réponses).
