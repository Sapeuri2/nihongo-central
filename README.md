# nihongo-central

Dépôt de l'**agent central** des applis d'apprentissage du japonais
([grammaire](https://sapeuri2.github.io/nihongo-grammaire/), [vocabulaire](https://sapeuri2.github.io/nihongo-vocabulaire/),
[kanji](https://sapeuri2.github.io/nihongo-kanji/)).

L'agent central est le seul à modifier le **code** (moteur commun et code propre à chaque appli).
Chaque appli a sa propre instance Claude qui ne gère que son **contenu**.

- [ARCHITECTURE.md](ARCHITECTURE.md) : comment les applis sont faites, données à ne jamais casser.
- [BACKLOG.md](BACKLOG.md) : demandes, statut, applis concernées.
