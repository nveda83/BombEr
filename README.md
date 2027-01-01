# Knallbande

Ein Bomben-Arena-Spiel im alten Pixel-Stil für Handy, Tablet und PC. Zwanzig Figuren legen Bomben in einem Raster, sprengen Wände und sammeln Fähigkeiten. Gespielt wird allein gegen den Computer oder online zu viert, auf fertigen Maps oder auf selbst gebauten.

Das Spiel läuft komplett im Browser und braucht keine Anmeldung. Eigene Maps bleiben in dem Browser gespeichert, in dem sie gebaut wurden.

## Aufbau

- `index.html`: das fertige Spiel. Diese Datei zeigt GitHub Pages an.
- `src/`: der Quelltext
- `lib/`: PeerJS (MIT-Lizenz) für die Online-Lobby
- `server/`, `wrangler.jsonc`, `.assetsignore`: Reserve für einen eigenen Dienst bei Cloudflare, zurzeit nicht gebraucht
- `build.sh`: baut aus `src/` die `index.html`
- `tests/`: automatische Tests

Änderungen gehören in `src/`. Danach `sh build.sh` ausführen, sonst fehlen sie in `index.html`.

## Tests

Aus dem Hauptordner starten, zum Beispiel `node tests/unit.js`. Die Tests im Browser (`t*.js`) brauchen Playwright. `tests/web.js` prüft das Spiel als normale Webseite: Start ohne Anmeldung und das Speichern eigener Maps.

`tests/t20.js` prüft den Mehrspieler, `tests/nat.js` die Meldung bei Netzen ohne Weg zueinander. `tests/sleep.js` prüft, was passiert, wenn der Besitzer der Lobby kurz in einer anderen App ist. Alle drei brauchen zusätzlich `npm i peer`.

## Online spielen

Das Spiel läuft auf GitHub Pages. Wer eine Lobby öffnet, verbindet sich über den öffentlichen Vermittlungsserver von PeerJS direkt mit den Geräten der Mitspieler. Ein Konto braucht niemand.

- Mitspieler können bei direkten Verbindungen die IP-Adresse des anderen Geräts sehen.
- Zwischen manchen Netzen klappt die direkte Verbindung nicht. Das Spiel zeigt dann eine Meldung.
- Der Besitzer der Lobby muss die Seite offen lassen.
