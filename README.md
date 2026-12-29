# Faim de loup

[English](README.en.md)

Un loup-garou de soirée pour une télé Samsung. La télé raconte et arbitre, chacun joue sur son téléphone, et personne ne se sacrifie pour faire le meneur. De 5 à 12 joueurs, en Wi-Fi ou en 4G, sans compte ni appli à installer sur les téléphones.

L'écran est un théâtre d'ombres : douze marionnettes de papier, un village, un loup qui passe devant la lune.

## Une partie

1. La télé montre un code et un QR code. Chacun entre son prénom et choisit sa marionnette. Avant la première nuit, la télécommande choisit qui raconte : le croque-mort, le vieux, le comédien ou le patron de bar.
2. Chacun découvre sa carte en gardant le doigt appuyé sur l'écran. Elle disparaît dès qu'on le lève.
3. La nuit, **tout le monde** touche un visage, puis un bouton sur trois. Les loups choisissent leur proie, la voyante regarde une carte, les villageois misent sur un suspect. Les écrans ont la même forme et la même lumière : impossible de deviner un rôle en regardant les voisins.
4. Au matin, la télé montre qui manque, et sa carte. La première nuit ne tue personne.
5. Trois minutes pour débattre, moins si tout le monde est prêt.
6. Le vote, au choix sur l'écran d'accueil : **en direct**, la télé montre qui vote contre qui, ou **à main levée**, et l'hôte note le résultat.

Les morts deviennent des fantômes : ils voient toutes les cartes, parient sur le camp gagnant et choisissent chaque nuit un bruit que la télé fera.

| Rôle | Pouvoir |
| --- | --- |
| Loup | Choisit une proie avec sa meute |
| Voyante | Voit une carte par nuit |
| Sorcière | Un flacon pour sauver, un pour empoisonner, un seul par nuit |
| Chasseur | Emporte quelqu'un en mourant |
| Allumeur | Une fois, allume chez quelqu'un : au matin, la télé montre l'ombre d'un loup ou d'un humain, sans dire chez qui |
| Amoureux | Si l'un meurt, l'autre aussi ; ils gagnent s'il ne reste qu'eux |

Un loup jusqu'à 6 joueurs, deux de 7 à 11, trois à 12. Chasseur à partir de 7, allumeur et amoureux à partir de 8.

## Comment ça marche

- `jeu/regles.js` : toutes les règles, sans écran ni réseau. La télé seule tient la partie.
- `lib/salle.js` : la télé et les téléphones se parlent par deux relais MQTT publics. Les messages ne sont pas chiffrés : c'est un jeu entre amis, pas un coffre-fort.
- `tele/` : l'appli de la télé. `index.html`, `tel.js`, `tel.css` : la page des téléphones.
- `lib/papier.js` : les marionnettes, dessinées en code.
- `tele/bruits/` : de vrais enregistrements en CC0, auteurs et pages dans `SOURCES.md` ; `tools/bruits.py` les coupe et les égalise.
- `jeu/phrases.js` : tout ce que dit le narrateur, et les quatre voix qui peuvent le dire. `tele/voix/` : un dossier par voix, un son par phrase ; seule la voix choisie se charge, et sans elle le texte s'affiche quand même.

La partie est gardée à chaque choix. Un téléphone coupé, rechargé ou remplacé retrouve sa place, et la télé reprend où elle en était.

## Construire et essayer

```sh
python3 tools/construire.py            # construit/FaimDeLoup.wgt
node essais/regles.mjs                 # les règles, puis des centaines de parties au hasard
node essais/equilibre.mjs              # combien de parties les loups gagnent
node essais/relais.mjs                 # un téléphone parti reste parti, même avec un relais en retard
node essais/coupures.mjs               # coupures et reprises, par les vrais relais
python essais/voix.py                  # chaque voix est entière, une seule se charge (Playwright)
python essais/navigateur.py SORTIE 8   # une partie entière avec huit téléphones (Playwright)
```

Le QR code du Wi-Fi de la maison vient d'un fichier local, jamais du dépôt.

## Licences

Code sous licence MIT. Bruits en CC0, par Joseph Sardin (BigSoundBank), betchkal, Vrymaa et ondrosik (Freesound). Police Almendra d'Ana Sanfelippo, SIL Open Font License. QR code : qrcode-generator de Kazuhiko Arase, MIT.
