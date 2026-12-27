#!/bin/bash
# Lance un essai de navigateur sur le PC fixe et rapporte ses photos.   essais/fixe.sh SORTIE essais/navigateur.py [arguments…]
set -eu
ici=$(cd "$(dirname "$0")/.." && pwd); out=$1; essai=$2; shift 2
D=.cache/essai-loup-garou/jeu-$(basename "$out"); mkdir -p "$out"
tar -C "$ici" --exclude=.git --exclude=construit -c . | timeout "${TEMPS:-170}" ssh pc-fixe "bash -c 'mkdir -p ~/$D && cd ~/$D && tar -xm && rm -rf photos
PAGE=${PAGE:-} CHROMIUM=\$(ls ~/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell | tail -1) PYTHONPATH=~/.cache/essai-soiree/venv/lib/python3.14/site-packages nice -n 10 timeout ${TEMPS:-170} python3 $essai photos $* >&2; mkdir -p photos; tar -C photos -c .'" | tar -C "$out" -xm
