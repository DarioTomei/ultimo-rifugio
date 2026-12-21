#!/bin/sh
# Scarica la mesh base di MakeHuman (CC0) e i pesi delle ossa nella cartella dati/ (non va nel repo: sono 2,6 MB)
set -e
cd "$(dirname "$0")"; mkdir -p dati
R=https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data
curl -sSL -o dati/base.obj "$R/3dobjs/base.obj"
curl -sSL -o dati/default_weights.mhw "$R/rigs/default_weights.mhw"
ls -l dati
