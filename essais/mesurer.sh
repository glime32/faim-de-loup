#!/bin/bash
# Fluidité sur un petit cœur bridé du Yoga, seule : petit-coeur.sh attend son tour et remet la vitesse du cœur à la fin.
#   essais/mesurer.sh [JOUEURS]      COUTS=1 pour voir ce que coûte chaque élément
ici=$(cd "$(dirname "$0")" && pwd)
export PYTHON=/usr/bin/python3 PYTHONPATH=$(ls -d ~/.cache/essai-pw*/venv/lib/python3.13/site-packages | head -1) PLAYWRIGHT_NODEJS_PATH=/usr/bin/node JOUEURS=${1:-8}
export CHROMIUM=$(ls ~/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell | tail -1)
export DRAPEAUX="--use-angle=gl-egl --enable-gpu --ignore-gpu-blocklist --enable-gpu-rasterization"
date +%H:%M
timeout 240 sh "$ici/petit-coeur.sh"
