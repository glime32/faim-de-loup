# Faim de loup

[Français](README.md)

A werewolf party game for Samsung TVs. The TV tells the story and runs the rules, everyone plays on their phone, and nobody has to give up their seat to be the moderator. 5 to 12 players, on Wi-Fi or mobile data, with no account and nothing to install on the phones. The game is in French.

The screen is a shadow theatre: twelve paper puppets, a village, and a wolf walking past the moon.

At night **everyone** taps a face, then one of three buttons, whatever their role, and all the screens look the same. Dead players become ghosts: they see every card, bet on the winners and pick a noise for the TV to make each night. The host chooses between a live vote and a show of hands, and picks one of four storytellers with the remote.

- `jeu/regles.js`: every rule, no screen and no network. Only the TV holds the game.
- `lib/salle.js`: TV and phones talk through two public MQTT relays. Messages are not encrypted.
- `tele/`: the TV app. `index.html`, `tel.js`, `tel.css`: the phone page.

Build with `python3 tools/construire.py`, test with `node essais/regles.mjs`.

MIT licensed. Sounds are real CC0 recordings by Joseph Sardin (BigSoundBank), betchkal, Vrymaa and ondrosik (Freesound), listed in `tele/bruits/SOURCES.md`. Font: Almendra by Ana Sanfelippo, SIL Open Font License. QR code: qrcode-generator by Kazuhiko Arase, MIT.
