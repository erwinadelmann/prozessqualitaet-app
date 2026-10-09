#!/bin/bash
# Doppelklick: stellt Prozessqualität (geschützte Fassung hinter dem Zugangstor) online.
# Die App selbst liegt geschützt in der Datenbank; hier wird nur die Anmeldeseite mit Bildern veröffentlicht.
cd "/Volumes/Externe/000_Claude/Claude/Projects/prozessqualitaet-app/deploy-geschuetzt" || { echo "Externe Platte fehlt."; read -n 1; exit 1; }
npx vercel link --yes --project prozessqualitaet-app && npx vercel --prod --yes
echo ""
read -n 1 -s -r -p "Fertig. Zum Schließen eine Taste drücken."
