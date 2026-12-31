# Knallbande

Ein Bomben-Arena-Spiel im alten Pixel-Stil für Handy, Tablet und PC. Fünf Tiere legen Bomben in einem Raster, sprengen Wände und sammeln Fähigkeiten. Gespielt wird gegen den Computer, auf fertigen Maps oder auf selbst gebauten.

Das Spiel läuft komplett im Browser und braucht keine Anmeldung. Eigene Maps bleiben in dem Browser gespeichert, in dem sie gebaut wurden.

## Aufbau

- `index.html`: das fertige Spiel. Diese Datei zeigt GitHub Pages an.
- `src/`: der Quelltext
- `build.sh`: baut aus `src/` die `index.html`
- `tests/`: automatische Tests

Änderungen gehören in `src/`. Danach `sh build.sh` ausführen, sonst fehlen sie in `index.html`.

## Tests

Aus dem Hauptordner starten, zum Beispiel `node tests/unit.js`. Die Tests im Browser (`t*.js`) brauchen Playwright. `tests/web.js` prüft das Spiel als normale Webseite: Start ohne Anmeldung und das Speichern eigener Maps.

`tests/t20.js` prüft den Mehrspieler-Teil. Der ist zurzeit ausgeblendet (Schalter `FEAT` in `src/main.js`) und noch nicht fertig, deshalb schlägt dieser Test fehl.
