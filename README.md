# Knallbande

Ein Bomben-Arena-Spiel im alten Pixel-Stil für Handy, Tablet und PC. Fünf Tiere legen Bomben in einem Raster, sprengen Wände und sammeln Fähigkeiten. Gespielt wird allein gegen den Computer oder online zu viert, auf fertigen Maps oder auf selbst gebauten.

Das Spiel läuft komplett im Browser und braucht keine Anmeldung. Eigene Maps bleiben in dem Browser gespeichert, in dem sie gebaut wurden.

## Aufbau

- `index.html`: das fertige Spiel. Diese Datei zeigt GitHub Pages an.
- `src/`: der Quelltext
- `server/worker.js`: vermittelt die Online-Lobbys bei Cloudflare
- `wrangler.jsonc`, `.assetsignore`: Einstellungen für Cloudflare, ohne Zugangsdaten
- `build.sh`: baut aus `src/` die `index.html`
- `tests/`: automatische Tests

Änderungen gehören in `src/`. Danach `sh build.sh` ausführen, sonst fehlen sie in `index.html`.

## Tests

Aus dem Hauptordner starten, zum Beispiel `node tests/unit.js`. Die Tests im Browser (`t*.js`) brauchen Playwright. `tests/web.js` prüft das Spiel als normale Webseite: Start ohne Anmeldung und das Speichern eigener Maps.

Der Mehrspieler-Test `tests/t20.js` braucht den Dienst auf dem eigenen Rechner: `npx wrangler dev --port 8799 --ip 127.0.0.1`.

## Online spielen

Cloudflare liefert das Spiel aus und vermittelt die Lobbys, beides aus diesem Repository. Dazu bei Cloudflare unter „Workers & Pages“ das Repository als Anwendung mit dem Namen `knallbande` verbinden. Gespeichert werden nur der Besitzer einer Lobby und ihre Sperren, als zufällige Kennungen und nur, solange die Lobby offen ist.

Auf GitHub Pages läuft das Spiel auch, dort aber ohne Online-Lobby, solange in `src/main.js` bei `SERVER` keine Adresse steht.
