#!/bin/sh
# setzt die Quelldateien unverändert zu einer einzigen HTML-Datei zusammen
cd "$(dirname "$0")" && python3 -I - <<'P'
h=open('src/page.html').read()
s=''.join('<script>\n'+open('src/'+f).read()+'</script>\n' for f in ['engine.js','art.js','audio.js','main.js','room.js','direct.js','net.js','save.js'])
open('index.html','w').write(h.replace('<!--SCRIPTS-->',s))
P
